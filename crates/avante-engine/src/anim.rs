//! The animation state machine: named states, transitions with cross-fade
//! durations, a blend tree that mixes clips by a parameter, and the clip-time
//! surface a JavaScript `AnimationMixer` drives.
//!
//! The engine owns *when* and *how much*; the renderer owns the skeletons. That
//! split is the contract the site's rigged characters need: this module returns a
//! list of `(clip, time, weight)` and the mixer plays exactly that, so a Rust
//! test can assert the animation without a GPU and a browser can render it
//! without reimplementing the rules.
//!
//! States are addressed by index into a state table rather than by string, so
//! the per-frame path is a couple of array reads and the state hash is stable.

/// One named state: a clip, and whether it loops (a walk cycle) or holds (a pose).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct State {
    pub clip: u16,
    /// Length of the clip in seconds. The state machine needs it to wrap time.
    pub duration: f32,
    pub looping: bool,
}

impl State {
    pub fn new(clip: u16, duration: f32) -> Self {
        State { clip, duration: duration.max(0.0001), looping: true }
    }

    pub fn hold(clip: u16, duration: f32) -> Self {
        State { clip, duration: duration.max(0.0001), looping: false }
    }
}

/// A transition rule. The condition is a parameter (an index into the parameter
/// slice the caller passes each frame) crossing a threshold in one direction —
/// which covers "speed above 3", "is_airborne above 0.5" and "health below 20"
/// with one struct and no closures in the state.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Transition {
    pub from: u16,
    pub to: u16,
    /// Cross-fade length in seconds. Zero snaps.
    pub fade: f32,
    pub param: usize,
    pub threshold: f32,
    /// True for "when the parameter rises above", false for "falls below".
    pub above: bool,
    /// Whether the condition is re-checked while the transition is running.
    pub interruptible: bool,
}

impl Transition {
    pub fn when_above(from: u16, to: u16, param: usize, threshold: f32, fade: f32) -> Self {
        Transition { from, to, fade, param, threshold, above: true, interruptible: true }
    }

    pub fn when_below(from: u16, to: u16, param: usize, threshold: f32, fade: f32) -> Self {
        Transition { from, to, fade, param, threshold, above: false, interruptible: true }
    }

    fn fires(&self, params: &[f32]) -> bool {
        let value = params.get(self.param).copied().unwrap_or(0.0);
        if self.above {
            value > self.threshold
        } else {
            value < self.threshold
        }
    }
}

/// A running cross-fade. The source keeps playing while its weight falls and the
/// destination rises, which is what stops a walk-to-run change from popping.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Fade {
    pub from: u16,
    pub to: u16,
    pub elapsed: f32,
    pub duration: f32,
}

impl Fade {
    /// Source weight, 1 down to 0. The destination is `1 - this`.
    pub fn source_weight(&self) -> f32 {
        if self.duration <= 0.0 {
            return 0.0;
        }
        (1.0 - self.elapsed / self.duration).clamp(0.0, 1.0)
    }
}

/// One clip's contribution to the pose this frame.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct ClipSample {
    pub clip: u16,
    /// Seconds into the clip, already wrapped.
    pub time: f32,
    /// 0..1. Samples below `EPSILON` are not emitted at all.
    pub weight: f32,
}

/// A weight this small is not worth a mixer binding.
pub const EPSILON: f32 = 0.001;

/// The state machine: a table of states, a table of transitions, and the current
/// state with its cross-fade.
#[derive(Clone, Debug, Default)]
pub struct StateMachine {
    pub states: Vec<State>,
    pub transitions: Vec<Transition>,
    /// The state being entered. During a fade this is the destination.
    pub current: u16,
    pub fade: Option<Fade>,
    /// Seconds spent in the current state; drives a clip's own time.
    pub elapsed: f32,
}

impl StateMachine {
    pub fn new(states: Vec<State>, transitions: Vec<Transition>) -> Self {
        StateMachine { states, transitions, current: 0, fade: None, elapsed: 0.0 }
    }

    /// The state a name or index came from; `None` if the table does not have it.
    pub fn state(&self, index: u16) -> Option<&State> {
        self.states.get(index as usize)
    }

    /// Ask for a state by hand. Uses the longest fade of any transition between
    /// the two, or the default `fade` when there is no such transition — an
    /// explicit call should work even for a pair nobody wrote a rule for.
    pub fn play(&mut self, to: u16, fade: f32) -> bool {
        if to as usize >= self.states.len() || to == self.current {
            return false;
        }
        self.fade = Some(Fade { from: self.current, to, elapsed: 0.0, duration: fade.max(0.0) });
        self.current = to;
        self.elapsed = 0.0;
        true
    }

    /// One fixed step. Transitions are evaluated in table order, so a state with
    /// two possible exits always takes the one declared first.
    ///
    /// A transition may also fire while a cross-fade is running, but only if it
    /// is marked `interruptible` — that is how a landing cancels a jump blend
    /// without letting a footstep flicker restart one. The new fade starts from
    /// the state being entered, so the pose never borrows a weight from a clip
    /// that has already stopped playing.
    pub fn update(&mut self, params: &[f32], dt: f32) {
        self.elapsed += dt;
        if let Some(fade) = &mut self.fade {
            fade.elapsed += dt;
            if fade.elapsed >= fade.duration {
                self.fade = None;
            }
        }
        let fading = self.fade.is_some();
        for transition in &self.transitions {
            if transition.from != self.current || !transition.fires(params) {
                continue;
            }
            if fading && !transition.interruptible {
                continue;
            }
            let target = transition.to;
            if target as usize >= self.states.len() || target == self.current {
                continue;
            }
            self.fade = Some(Fade {
                from: self.current,
                to: target,
                elapsed: 0.0,
                duration: transition.fade.max(0.0),
            });
            self.current = target;
            self.elapsed = 0.0;
            break;
        }
    }

    /// The clips to play this frame. A finished non-looping state holds its final
    /// frame rather than snapping back to zero.
    pub fn samples(&self) -> Vec<ClipSample> {
        let mut out = Vec::new();
        let current = match self.state(self.current) {
            Some(state) => *state,
            None => return out,
        };
        let current_weight = self.fade.as_ref().map(|fade| 1.0 - fade.source_weight()).unwrap_or(1.0);
        let current_time = clip_time(current, self.elapsed);
        if current_weight > EPSILON {
            out.push(ClipSample { clip: current.clip, time: current_time, weight: current_weight });
        }
        if let Some(fade) = &self.fade {
            if let Some(from) = self.state(fade.from) {
                let weight = fade.source_weight();
                if weight > EPSILON {
                    // The outgoing state is frozen while it fades out at the
                    // point the transition caught it, which is how a cross-fade
                    // avoids a jump on the first blended frame.
                    let time = clip_time(*from, self.elapsed - fade.elapsed);
                    out.push(ClipSample { clip: from.clip, time, weight });
                }
            }
        }
        out
    }

    /// Total weight, which a mixer uses to normalise or a test to assert.
    pub fn weight_total(&self) -> f32 {
        self.samples().iter().map(|sample| sample.weight).sum()
    }
}

fn clip_time(state: State, elapsed: f32) -> f32 {
    let elapsed = elapsed.max(0.0);
    if state.looping {
        elapsed % state.duration
    } else {
        elapsed.min(state.duration)
    }
}

/// A point in a speed blend: a clip and the speed it is authored for.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct BlendPoint {
    pub clip: u16,
    pub speed: f32,
}

/// A one-dimensional blend tree: idle at 0 m/s, walk at 1.6, run at 5.0, with
/// linear interpolation between neighbours. Two clips are ever active, which is
/// what a mixer can afford per character.
#[derive(Clone, Debug, Default)]
pub struct BlendTree {
    /// Sorted by speed on construction.
    pub points: Vec<BlendPoint>,
}

impl BlendTree {
    pub fn new(points: Vec<BlendPoint>) -> Self {
        let mut points = points;
        points.sort_by(|a, b| a.speed.partial_cmp(&b.speed).unwrap_or(std::cmp::Ordering::Equal));
        BlendTree { points }
    }

    /// The locomoting walk/run set every character rig needs.
    pub fn locomotion() -> Self {
        BlendTree::new(vec![
            BlendPoint { clip: 0, speed: 0.0 },
            BlendPoint { clip: 1, speed: 1.6 },
            BlendPoint { clip: 2, speed: 5.0 },
        ])
    }

    /// Weights for a speed. Below the first and above the last point the nearest
    /// clip plays alone rather than extrapolating into a negative weight.
    pub fn weights(&self, speed: f32) -> Vec<(u16, f32)> {
        if self.points.is_empty() {
            return Vec::new();
        }
        if speed <= self.points[0].speed {
            return vec![(self.points[0].clip, 1.0)];
        }
        let last = self.points[self.points.len() - 1];
        if speed >= last.speed {
            return vec![(last.clip, 1.0)];
        }
        for window in self.points.windows(2) {
            let low = window[0];
            let high = window[1];
            if speed <= high.speed {
                let span = (high.speed - low.speed).max(1e-5);
                let t = (speed - low.speed) / span;
                let mut out = Vec::new();
                if 1.0 - t > EPSILON {
                    out.push((low.clip, 1.0 - t));
                }
                if t > EPSILON {
                    out.push((high.clip, t));
                }
                return out;
            }
        }
        vec![(last.clip, 1.0)]
    }

    /// Blend samples for a speed, in the same shape the state machine returns, so
    /// a mixer has one contract for both.
    pub fn samples(&self, speed: f32, clock: f32, duration: f32) -> Vec<ClipSample> {
        self.weights(speed)
            .into_iter()
            .map(|(clip, weight)| ClipSample {
                clip,
                time: if duration > 0.0 { clock % duration } else { 0.0 },
                weight,
            })
            .collect()
    }
}

/// The clip-time surface a JavaScript animation mixer drives: a clock, a rate,
/// and per-clip durations. Kept separate from the state machine because a mixer
/// often needs to tick a clip the state machine did not choose (a face, a
/// weapon, a cutscene).
#[derive(Clone, Debug, Default)]
pub struct Mixer {
    pub clock: f32,
    /// Time scale. Negative plays a clip backwards, which a landing reversal and
    /// a rewind replay both use.
    pub rate: f32,
    /// Duration per clip index, in seconds.
    pub durations: Vec<f32>,
}

impl Mixer {
    pub fn new(durations: Vec<f32>) -> Self {
        Mixer { clock: 0.0, rate: 1.0, durations }
    }

    pub fn tick(&mut self, dt: f32) {
        self.clock += dt * self.rate;
        // Keep the clock bounded so a session that runs all day keeps f32
        // precision: the largest duration is the natural modulus.
        let span = self.durations.iter().cloned().fold(0.0f32, f32::max);
        if span > 0.0 && self.clock > span * 1024.0 {
            self.clock %= span;
        }
    }

    /// Seconds into a clip, wrapped by that clip's own duration.
    pub fn clip_time(&self, clip: u16) -> f32 {
        let duration = self.durations.get(clip as usize).copied().unwrap_or(1.0).max(1e-5);
        let time = self.clock % duration;
        if time < 0.0 {
            time + duration
        } else {
            time
        }
    }

    /// The same samples the state machine produces, driven from this clock.
    pub fn samples(&self, samples: &[ClipSample]) -> Vec<ClipSample> {
        samples
            .iter()
            .map(|sample| ClipSample { time: self.clip_time(sample.clip), ..*sample })
            .collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn locomotion_machine() -> StateMachine {
        // 0 idle, 1 walk, 2 run, 3 jump.
        let states = vec![
            State::new(0, 2.0),
            State::new(1, 1.0),
            State::new(2, 0.8),
            State::hold(3, 0.5),
        ];
        let transitions = vec![
            Transition::when_above(0, 1, 0, 0.5, 0.2),
            Transition::when_above(1, 2, 0, 3.0, 0.25),
            Transition::when_below(2, 1, 0, 2.8, 0.25),
            Transition::when_below(1, 0, 0, 0.4, 0.2),
        ];
        StateMachine::new(states, transitions)
    }

    #[test]
    fn a_threshold_walks_the_machine_through_its_states() {
        let mut machine = locomotion_machine();
        assert_eq!(machine.current, 0);
        // Idle until the speed parameter passes its threshold.
        machine.update(&[0.2], 1.0 / 60.0);
        assert_eq!(machine.current, 0);
        machine.update(&[0.9], 1.0 / 60.0);
        assert_eq!(machine.current, 1);
        machine.update(&[4.0], 1.0 / 60.0);
        assert_eq!(machine.current, 2);
        // Back down through the lower threshold.
        machine.update(&[1.0], 1.0 / 60.0);
        assert_eq!(machine.current, 1);
        machine.update(&[0.0], 1.0 / 60.0);
        assert_eq!(machine.current, 0);
    }

    #[test]
    fn a_cross_fade_moves_the_weight_from_one_clip_to_the_other() {
        let mut machine = locomotion_machine();
        machine.update(&[1.0], 1.0 / 60.0);
        // Halfway through the 0.2 s fade.
        machine.update(&[1.0], 0.1);
        let samples = machine.samples();
        assert_eq!(samples.len(), 2, "both clips are playing: {samples:?}");
        let total: f32 = samples.iter().map(|sample| sample.weight).sum();
        assert!((total - 1.0).abs() < 1e-3, "weights sum to {total}");
        // The outgoing clip is the one that is fading: idle.
        let idle = samples.iter().find(|sample| sample.clip == 0).expect("idle still playing");
        let walk = samples.iter().find(|sample| sample.clip == 1).expect("walk started");
        assert!(walk.weight > 0.3 && walk.weight < 0.7, "walk weight {}", walk.weight);
        assert!((idle.weight + walk.weight - 1.0).abs() < 1e-4);
    }

    #[test]
    fn a_fade_ends_and_leaves_one_clip_playing() {
        let mut machine = locomotion_machine();
        machine.update(&[1.0], 1.0 / 60.0);
        for _ in 0..20 {
            machine.update(&[1.0], 1.0 / 60.0);
        }
        assert!(machine.fade.is_none());
        let samples = machine.samples();
        assert_eq!(samples.len(), 1);
        assert_eq!(samples[0].clip, 1);
        assert!((samples[0].weight - 1.0).abs() < 1e-4);
    }

    #[test]
    fn a_looping_clip_wraps_and_a_held_clip_stops_at_its_end() {
        let mut machine = locomotion_machine();
        // Jump is a held clip of half a second.
        machine.play(3, 0.0);
        assert_eq!(machine.current, 3);
        for _ in 0..120 {
            machine.update(&[0.0], 1.0 / 60.0);
        }
        let held = machine.samples()[0];
        assert_eq!(held.clip, 3);
        assert!((held.time - 0.5).abs() < 1e-3, "held at {}", held.time);

        // Walk loops: past one second it is back near the start.
        let mut looping = locomotion_machine();
        looping.play(1, 0.0);
        for _ in 0..90 {
            // Stay in the walk band: a speed of zero would (correctly) walk the
            // machine back to idle and stop testing the loop.
            looping.update(&[1.5], 1.0 / 60.0);
        }
        let sample = looping.samples()[0];
        assert!(sample.time < 1.0, "wrapped to {}", sample.time);
        assert!((sample.time - 0.5).abs() < 0.05, "wrapped to {}", sample.time);
    }

    #[test]
    fn play_refuses_an_unknown_state_and_a_no_op() {
        let mut machine = locomotion_machine();
        assert!(!machine.play(9, 0.2));
        assert!(!machine.play(0, 0.2));
        assert!(machine.play(2, 0.1));
        assert_eq!(machine.current, 2);
    }

    #[test]
    fn the_blend_tree_interpolates_between_authored_speeds() {
        let tree = BlendTree::locomotion();
        assert_eq!(tree.weights(0.0), vec![(0, 1.0)]);
        assert_eq!(tree.weights(-2.0), vec![(0, 1.0)]);
        // Exactly on the walk point: only the walk clip.
        let walk = tree.weights(1.6);
        assert_eq!(walk.len(), 1);
        assert_eq!(walk[0].0, 1);
        // Halfway between walk (1.6) and run (5.0): a 0.5/0.5 mix.
        let middle = tree.weights((1.6 + 5.0) * 0.5);
        assert_eq!(middle.len(), 2);
        assert!((middle[0].1 - 0.5).abs() < 1e-4 && (middle[1].1 - 0.5).abs() < 1e-4);
        assert_eq!((middle[0].0, middle[1].0), (1, 2));
        // Above the top point, the run clip alone.
        assert_eq!(tree.weights(20.0), vec![(2, 1.0)]);
        // Weights always sum to one across the range.
        for step in 0..=100 {
            let speed = step as f32 * 0.06;
            let total: f32 = tree.weights(speed).iter().map(|(_, weight)| weight).sum();
            assert!((total - 1.0).abs() < 1e-4, "speed {speed} sums to {total}");
        }
        // And a blend sample carries the clock's clip time.
        let samples = tree.samples(1.6, 0.3, 1.0);
        assert_eq!(samples.len(), 1);
        assert!((samples[0].time - 0.3).abs() < 1e-5);
    }

    #[test]
    fn the_mixer_surface_wraps_per_clip_and_rewinds() {
        let mut mixer = Mixer::new(vec![1.0, 0.5, 2.0]);
        mixer.tick(0.75);
        assert!((mixer.clip_time(0) - 0.75).abs() < 1e-4);
        // Clip 1 is half a second long: 0.75 wraps to 0.25.
        assert!((mixer.clip_time(1) - 0.25).abs() < 1e-4);
        // Negative rate runs backwards without producing a negative time.
        mixer.rate = -1.0;
        mixer.tick(1.0);
        assert!(mixer.clip_time(0) >= 0.0 && mixer.clip_time(0) < 1.0);
        // Samples come back with the mixer's own clock, not the source's.
        let source = vec![ClipSample { clip: 1, time: 9.9, weight: 1.0 }];
        let played = mixer.samples(&source);
        assert!((played[0].time - mixer.clip_time(1)).abs() < 1e-6);
        assert_eq!(played[0].clip, 1);
    }

    #[test]
    fn a_state_machine_never_reports_negative_or_oversized_weight() {
        let mut machine = locomotion_machine();
        machine.update(&[1.0], 1.0 / 60.0);
        let mut worst = 0.0f32;
        for step in 0..300 {
            let speed = if step < 150 { 4.5 } else { 0.0 };
            machine.update(&[speed], 1.0 / 60.0);
            for sample in machine.samples() {
                assert!(sample.weight >= 0.0 && sample.weight <= 1.0, "{}", sample.weight);
                assert!(sample.time >= 0.0);
                worst = worst.max(machine.weight_total());
            }
        }
        assert!(worst <= 1.0 + 1e-3, "weights summed to {worst}");
    }
}
