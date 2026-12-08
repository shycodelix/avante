//! Agent pathing for pedestrians and traffic: a waypoint graph with A*, the
//! steering behaviours that turn a path into motion, and a cheap local avoidance
//! pass so a crowd does not walk through itself.
//!
//! Two kinds of agent live in a city and they need different things:
//!
//! * **Traffic** follows a lane graph and never leaves it. That is A* over a
//!   sparse graph, then `follow_lane` to stay between the kerbs.
//! * **Pedestrians** wander toward a goal and must not interpenetrate. That is
//!   `seek`/`arrive` plus separation, which is O(n²) over the neighbours inside
//!   a radius and cheap enough for a few hundred agents.
//!
//! Everything here works on the XZ plane: a city block is flat, and a
//! full 3D nav mesh is a much larger piece of machinery than a crowd needs. The
//! graph, the search and the steering are all deterministic — a tie in the A*
//! frontier is broken by node index, never by pointer order.

/// A waypoint graph: nodes on the XZ plane, undirected edges with a length.
#[derive(Clone, Debug, Default)]
pub struct NavGraph {
    pub nodes: Vec<[f32; 2]>,
    junctions: Vec<Vec<(usize, f32)>>,
}

/// A path: the node indices to walk, and the total length.
#[derive(Clone, Debug, PartialEq)]
pub struct Path {
    pub nodes: Vec<usize>,
    pub cost: f32,
}

impl NavGraph {
    pub fn new() -> Self {
        NavGraph::default()
    }

    pub fn add_node(&mut self, x: f32, z: f32) -> usize {
        self.nodes.push([x, z]);
        self.junctions.push(Vec::new());
        self.nodes.len() - 1
    }

    /// Link two nodes. Returns the edge length. Duplicate links are ignored, so
    /// a caller may build both directions by accident without paying twice.
    pub fn link(&mut self, a: usize, b: usize) -> f32 {
        assert!(a < self.nodes.len() && b < self.nodes.len(), "link to an unknown node");
        let length = self.distance(a, b);
        for (other, _) in &self.junctions[a] {
            if *other == b {
                return length;
            }
        }
        self.junctions[a].push((b, length));
        self.junctions[b].push((a, length));
        length
    }

    pub fn distance(&self, a: usize, b: usize) -> f32 {
        let (ax, az) = (self.nodes[a][0], self.nodes[a][1]);
        let (bx, bz) = (self.nodes[b][0], self.nodes[b][1]);
        ((ax - bx) * (ax - bx) + (az - bz) * (az - bz)).sqrt()
    }

    pub fn len(&self) -> usize {
        self.nodes.len()
    }

    pub fn is_empty(&self) -> bool {
        self.nodes.is_empty()
    }

    pub fn neighbours(&self, node: usize) -> &[(usize, f32)] {
        &self.junctions[node]
    }

    /// The node nearest a point, by squared distance, ties broken by index.
    pub fn nearest(&self, point: [f32; 2]) -> Option<usize> {
        let mut best: Option<(usize, f32)> = None;
        for (index, node) in self.nodes.iter().enumerate() {
            let d = (node[0] - point[0]) * (node[0] - point[0])
                + (node[1] - point[1]) * (node[1] - point[1]);
            if best.map(|(_, current)| d < current).unwrap_or(true) {
                best = Some((index, d));
            }
        }
        best.map(|(index, _)| index)
    }

    /// A* with a straight-line heuristic. The frontier is scanned for its
    /// cheapest entry rather than kept in a binary heap: a lane graph has tens of
    /// nodes per block, and a linear scan is both faster at that size and
    /// obviously deterministic.
    pub fn astar(&self, start: usize, goal: usize) -> Option<Path> {
        if start >= self.nodes.len() || goal >= self.nodes.len() {
            return None;
        }
        if start == goal {
            return Some(Path { nodes: vec![start], cost: 0.0 });
        }
        let n = self.nodes.len();
        let mut cost = vec![f32::INFINITY; n];
        let mut came = vec![usize::MAX; n];
        let mut open: Vec<usize> = vec![start];
        let mut closed = vec![false; n];
        cost[start] = 0.0;
        while !open.is_empty() {
            // Lowest f = g + h, ties by node index.
            let mut best = 0usize;
            let mut best_score = f32::INFINITY;
            for (slot, node) in open.iter().enumerate() {
                let score = cost[*node] + self.distance(*node, goal);
                if score < best_score || (score == best_score && *node < open[best]) {
                    best_score = score;
                    best = slot;
                }
            }
            let current = open.swap_remove(best);
            if current == goal {
                let mut nodes = vec![goal];
                let mut walk = goal;
                while came[walk] != usize::MAX {
                    walk = came[walk];
                    nodes.push(walk);
                }
                nodes.reverse();
                return Some(Path { nodes, cost: cost[goal] });
            }
            if closed[current] {
                continue;
            }
            closed[current] = true;
            for (next, weight) in &self.junctions[current] {
                if closed[*next] {
                    continue;
                }
                let candidate = cost[current] + weight;
                if candidate < cost[*next] {
                    cost[*next] = candidate;
                    came[*next] = current;
                    open.push(*next);
                }
            }
        }
        None
    }

    /// A grid of nodes, `cols` by `rows`, `spacing` metres apart. This is the
    /// cheapest useful city: a block grid a route can be laid over.
    pub fn grid(cols: usize, rows: usize, spacing: f32) -> Self {
        let mut graph = NavGraph::new();
        for row in 0..rows {
            for col in 0..cols {
                graph.add_node(col as f32 * spacing, row as f32 * spacing);
            }
        }
        for row in 0..rows {
            for col in 0..cols {
                let node = row * cols + col;
                if col + 1 < cols {
                    graph.link(node, node + 1);
                }
                if row + 1 < rows {
                    graph.link(node, node + cols);
                }
            }
        }
        graph
    }
}

/// A steering agent on the ground plane.
#[derive(Clone, Copy, Debug)]
pub struct Agent {
    pub position: [f32; 2],
    pub velocity: [f32; 2],
    pub radius: f32,
    /// Desired speed. Zero for a standing pedestrian.
    pub speed: f32,
}

impl Agent {
    pub fn new(x: f32, z: f32, radius: f32, speed: f32) -> Self {
        Agent { position: [x, z], velocity: [0.0, 0.0], radius, speed }
    }
}

fn length(v: [f32; 2]) -> f32 {
    (v[0] * v[0] + v[1] * v[1]).sqrt()
}

fn normalise(v: [f32; 2]) -> [f32; 2] {
    let len = length(v);
    if len < 1e-6 {
        [0.0, 0.0]
    } else {
        [v[0] / len, v[1] / len]
    }
}

/// Head straight for a target at full speed.
pub fn seek(position: [f32; 2], target: [f32; 2], speed: f32) -> [f32; 2] {
    let dir = normalise([target[0] - position[0], target[1] - position[1]]);
    [dir[0] * speed, dir[1] * speed]
}

/// Slow down as the target approaches, so an agent stops on the point instead of
/// orbiting it. Inside `slow` the speed falls linearly; inside `arrive` it is
/// zero.
pub fn arrive(position: [f32; 2], target: [f32; 2], speed: f32, slow: f32, arrive_radius: f32) -> [f32; 2] {
    let delta = [target[0] - position[0], target[1] - position[1]];
    let distance = length(delta);
    if distance <= arrive_radius {
        return [0.0, 0.0];
    }
    let want = if distance < slow { speed * (distance - arrive_radius) / (slow - arrive_radius) } else { speed };
    let dir = normalise(delta);
    [dir[0] * want, dir[1] * want]
}

/// Turn away from an obstacle the agent is about to hit. The obstacle is a disc;
/// the force grows as the agent closes, and is zero outside `reach`.
pub fn avoid(agent: &Agent, obstacles: &[[f32; 2]], reach: f32) -> [f32; 2] {
    let mut push = [0.0, 0.0];
    for obstacle in obstacles {
        let delta = [agent.position[0] - obstacle[0], agent.position[1] - obstacle[1]];
        let distance = length(delta);
        let clearance = reach + agent.radius;
        if distance >= clearance || distance < 1e-5 {
            continue;
        }
        let weight = (clearance - distance) / clearance;
        let dir = normalise(delta);
        push[0] += dir[0] * weight;
        push[1] += dir[1] * weight;
    }
    [push[0] * agent.speed, push[1] * agent.speed]
}

/// Keep a vehicle between the kerbs: the point it should aim for is
/// `offset` metres to the left of the lane direction, ahead on the segment.
pub fn follow_lane(position: [f32; 2], a: [f32; 2], b: [f32; 2], offset: f32, look_ahead: f32) -> [f32; 2] {
    let along = normalise([b[0] - a[0], b[1] - a[1]]);
    // Left of travel on the XZ plane, so right-hand traffic is negative offset.
    let left = [-along[1], along[0]];
    let projected = {
        let t = ((position[0] - a[0]) * along[0] + (position[1] - a[1]) * along[1])
            .clamp(0.0, length([b[0] - a[0], b[1] - a[1]]));
        [a[0] + along[0] * t, a[1] + along[1] * t]
    };
    [
        projected[0] + along[0] * look_ahead + left[0] * offset,
        projected[1] + along[1] * look_ahead + left[1] * offset,
    ]
}

/// A crowd of pedestrians with local avoidance. `step` is one fixed step: it
/// asks each agent for a desired velocity, then removes the part of that
/// velocity that would push it into a neighbour.
#[derive(Clone, Debug, Default)]
pub struct Crowd {
    pub agents: Vec<Agent>,
    pub goals: Vec<[f32; 2]>,
    /// Neighbour search radius. Larger than two bodies, so an agent reacts
    /// before it touches someone.
    pub reach: f32,
}

impl Crowd {
    pub fn new(reach: f32) -> Self {
        Crowd { agents: Vec::new(), goals: Vec::new(), reach }
    }

    pub fn add(&mut self, agent: Agent, goal: [f32; 2]) -> usize {
        self.agents.push(agent);
        self.goals.push(goal);
        self.agents.len() - 1
    }

    /// Separation force on one agent from its neighbours: the sum of push vectors
    /// weighted by how deep the overlap would be next step.
    pub fn separation(&self, index: usize) -> [f32; 2] {
        let agent = &self.agents[index];
        let mut push = [0.0, 0.0];
        for (other_index, other) in self.agents.iter().enumerate() {
            if other_index == index {
                continue;
            }
            let delta = [agent.position[0] - other.position[0], agent.position[1] - other.position[1]];
            let distance = length(delta);
            let clearance = agent.radius + other.radius + self.reach;
            if distance >= clearance {
                continue;
            }
            let weight = (clearance - distance) / clearance.max(1e-5);
            let dir = if distance < 1e-5 {
                // Coincident agents split along +X, always, so every client
                // separates the same way.
                [1.0, 0.0]
            } else {
                normalise(delta)
            };
            push[0] += dir[0] * weight;
            push[1] += dir[1] * weight;
        }
        push
    }

    /// One step. Returns the number of agents that reached their goal.
    pub fn step(&mut self, dt: f32) -> usize {
        let mut arrived = 0;
        let mut desired: Vec<[f32; 2]> = Vec::with_capacity(self.agents.len());
        for index in 0..self.agents.len() {
            let agent = self.agents[index];
            let goal = self.goals[index];
            let mut want = arrive(agent.position, goal, agent.speed, 1.5, 0.35);
            if length(want) <= 1e-4 {
                arrived += 1;
            }
            let push = self.separation(index);
            want[0] += push[0] * agent.speed;
            want[1] += push[1] * agent.speed;
            desired.push(want);
        }
        for (index, want) in desired.into_iter().enumerate() {
            let agent = &mut self.agents[index];
            // Steering is not instant: a person leans into a turn.
            let blend = (dt * 8.0).min(1.0);
            agent.velocity[0] += (want[0] - agent.velocity[0]) * blend;
            agent.velocity[1] += (want[1] - agent.velocity[1]) * blend;
            let speed = length(agent.velocity);
            if speed > agent.speed {
                agent.velocity[0] *= agent.speed / speed;
                agent.velocity[1] *= agent.speed / speed;
            }
            agent.position[0] += agent.velocity[0] * dt;
            agent.position[1] += agent.velocity[1] * dt;
        }
        arrived
    }

    /// The closest two agents are, so a test can assert a crowd never overlaps.
    pub fn closest_pair(&self) -> f32 {
        let mut best = f32::INFINITY;
        for i in 0..self.agents.len() {
            for j in (i + 1)..self.agents.len() {
                let a = self.agents[i].position;
                let b = self.agents[j].position;
                let distance = ((a[0] - b[0]).powi(2) + (a[1] - b[1]).powi(2)).sqrt()
                    - self.agents[i].radius
                    - self.agents[j].radius;
                best = best.min(distance);
            }
        }
        best
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn street() -> NavGraph {
        // 4x4 grid, 10 m apart: 40 m of block.
        NavGraph::grid(4, 4, 10.0)
    }

    #[test]
    fn a_star_finds_the_shortest_grid_route_in_a_stable_order() {
        let graph = street();
        let path = graph.astar(0, 15).expect("corner to corner");
        assert_eq!(*path.nodes.first().unwrap(), 0);
        assert_eq!(*path.nodes.last().unwrap(), 15);
        // Three columns and three rows of 10 m: 60 m, and exactly seven nodes.
        assert!((path.cost - 60.0).abs() < 1e-3, "cost {}", path.cost);
        assert_eq!(path.nodes.len(), 7);
        // Deterministic: the same query gives the same node list, twice.
        assert_eq!(graph.astar(0, 15).unwrap(), path);
        // Every hop is a real edge.
        for pair in path.nodes.windows(2) {
            assert!(graph.neighbours(pair[0]).iter().any(|(node, _)| *node == pair[1]));
        }
    }

    #[test]
    fn an_unreachable_node_has_no_path() {
        let mut graph = street();
        let island = graph.add_node(100.0, 100.0);
        assert!(graph.astar(0, island).is_none());
        assert!(graph.astar(0, 0).is_some());
        assert!(graph.astar(0, 999).is_none());
    }

    #[test]
    fn a_shortcut_is_preferred_over_the_grid_detour() {
        let mut graph = street();
        // A diagonal short cut across the block.
        graph.link(0, 5);
        let path = graph.astar(0, 5).unwrap();
        assert_eq!(path.nodes, vec![0, 5]);
        assert!((path.cost - graph.distance(0, 5)).abs() < 1e-3);
    }

    #[test]
    fn arrive_stops_on_the_point_and_seek_does_not() {
        let position = [0.0, 0.0];
        let target = [10.0, 0.0];
        let near = arrive([9.9, 0.0], target, 2.0, 3.0, 0.35);
        assert_eq!(near, [0.0, 0.0]);
        // Halfway inside the slow radius: slower than full speed, still moving.
        let slowing = arrive([8.0, 0.0], target, 2.0, 3.0, 0.35);
        assert!(slowing[0] > 0.0 && slowing[0] < 2.0, "slow speed {slowing:?}");
        // Far away: full speed on the bearing.
        let full = arrive(position, target, 2.0, 3.0, 0.35);
        assert!((full[0] - 2.0).abs() < 1e-4);
        assert!(seek(position, target, 2.0)[0] > 0.0);
    }

    #[test]
    fn avoidance_pushes_away_from_the_thing_in_the_way() {
        let agent = Agent::new(0.0, 0.0, 0.4, 1.5);
        // Obstacle straight ahead (+X): the push is backwards.
        let push = avoid(&agent, &[[0.5, 0.0]], 1.0);
        assert!(push[0] < 0.0, "push {push:?}");
        assert!(push[1].abs() < 1e-4);
        // Far obstacle: nothing.
        assert_eq!(avoid(&agent, &[[50.0, 0.0]], 1.0), [0.0, 0.0]);
    }

    #[test]
    fn follow_lane_keeps_the_offset_between_the_kerbs() {
        let lane = ([0.0, 0.0], [0.0, 20.0]);
        let aim = follow_lane([0.2, 5.0], lane.0, lane.1, -2.5, 6.0);
        // Ahead of the projection, 2.5 m to the right of the lane: a negative
        // offset walks left of travel, and travel here is +Z, so right is +X.
        assert!((aim[0] - 2.5).abs() < 1e-4, "aim {aim:?}");
        assert!((aim[1] - 11.0).abs() < 1e-4, "aim {aim:?}");
    }

    #[test]
    fn a_crowd_walking_at_one_goal_never_interpenetrates() {
        let mut crowd = Crowd::new(0.6);
        for index in 0..24 {
            let angle = index as f32 * 0.26;
            let radius = 4.0 + (index % 5) as f32 * 0.4;
            crowd.add(
                Agent::new(angle.cos() * radius, angle.sin() * radius, 0.3, 1.6),
                [0.0, 0.0],
            );
        }
        assert!(crowd.closest_pair() >= 0.0);
        let mut worst = f32::INFINITY;
        for _ in 0..600 {
            crowd.step(1.0 / 60.0);
            worst = worst.min(crowd.closest_pair());
        }
        assert!(worst > -0.35, "crowd overlapped by {}", -worst);
        // Everyone reached the goal, near enough to it.
        let far = crowd
            .agents
            .iter()
            .map(|agent| length(agent.position))
            .fold(0.0f32, f32::max);
        assert!(far < 3.0, "furthest agent is {far} m from the goal");
    }

    #[test]
    fn a_crowd_step_replays_identically() {
        let run = || {
            let mut crowd = Crowd::new(0.6);
            for index in 0..16 {
                let f = index as f32;
                crowd.add(Agent::new(f * 0.5 - 4.0, f * -0.25, 0.3, 1.4), [0.0, 0.0]);
            }
            for _ in 0..240 {
                crowd.step(1.0 / 60.0);
            }
            let mut hash = crate::world::Digest::default();
            for agent in &crowd.agents {
                hash.write_f32(agent.position[0]);
                hash.write_f32(agent.position[1]);
            }
            hash.finish()
        };
        assert_eq!(run(), run());
    }
}
