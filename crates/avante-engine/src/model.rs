//! The data model and its typed signals.
//!
//! A creator coming from Roblox already knows `Workspace` and `Lighting`, and
//! the brief asks the engine to keep that mental model. [`DataModel`] is that
//! tree: six roots, named children, and a path a script can resolve.
//!
//! [`Signal<T>`] is the event the tree fires when it changes. Two properties
//! matter and both are tested:
//!
//! * **Delivery is in connection order.** Two listeners that were connected in
//!   one order run in that order on every fire, so a client and a server that
//!   made the same connections see the same sequence.
//! * **A disconnected listener never runs again**, even though its slot may
//!   still be in the list until the next compaction. A stale connection is
//!   inert rather than dangerous.
//!
//! There is no thread safety here on purpose: a data model belongs to one
//! frame loop, exactly like [`crate::World`].

use crate::Root;

/// A node in the tree. Indices stay valid for the life of the model because a
/// node is never removed; a city that streams a district out marks the props,
/// it does not forget the street.
pub type NodeId = u16;

/// One node: a name, the root it hangs under, and its parent.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Node {
    pub name: &'static str,
    pub root: Root,
    pub parent: Option<NodeId>,
}

/// A child was added.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Added {
    pub id: NodeId,
    pub path: String,
}

/// One listener slot: the connection token and the listener, if still live.
///
/// Named so [`Signal`]'s slot list stays readable: the inline tuple tripped
/// `clippy::type_complexity` under the Windows gate, and this alias is the fix
/// clippy itself suggests.
type Slot<T> = (u32, Option<Box<dyn FnMut(&T)>>);

/// A typed event: listeners are `FnMut(&T)`, run in connection order.
#[derive(Default)]
pub struct Signal<T> {
    slots: Vec<Slot<T>>,
    next: u32,
    live: usize,
}

/// What `connect` hands back. It is a token, not an index into a live list, so
/// a connection id stays meaningful after a compaction.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Connection(u32);

impl<T> Signal<T> {
    pub fn new() -> Self {
        Signal { slots: Vec::new(), next: 0, live: 0 }
    }

    /// Connect a listener. Returns the token `disconnect` takes.
    pub fn connect(&mut self, listener: impl FnMut(&T) + 'static) -> Connection {
        // Compact before growing, not during a fire: a fire must not move the
        // slots it is walking.
        if self.live * 2 < self.slots.len() {
            self.slots.retain(|(_, listener)| listener.is_some());
        }
        let id = self.next;
        self.next += 1;
        self.slots.push((id, Some(Box::new(listener))));
        self.live += 1;
        Connection(id)
    }

    /// Remove a listener. Returns false for an unknown or already-removed one.
    pub fn disconnect(&mut self, connection: Connection) -> bool {
        let Some(slot) = self.slots.iter_mut().find(|(id, _)| *id == connection.0) else {
            return false;
        };
        if slot.1.take().is_none() {
            return false;
        }
        self.live -= 1;
        true
    }

    /// Deliver `value` to every live listener, in connection order. Returns how
    /// many ran, which is what a "did anyone hear that" test needs.
    pub fn fire(&mut self, value: &T) -> u32 {
        let mut ran = 0;
        for (_, listener) in self.slots.iter_mut() {
            if let Some(listener) = listener {
                listener(value);
                ran += 1;
            }
        }
        ran
    }

    pub fn len(&self) -> usize {
        self.live
    }

    pub fn is_empty(&self) -> bool {
        self.live == 0
    }
}

impl<T> std::fmt::Debug for Signal<T> {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("Signal").field("live", &self.live).field("slots", &self.slots.len()).finish()
    }
}

/// The scene tree: six roots and whatever a script hangs under them.
#[derive(Debug)]
pub struct DataModel {
    nodes: Vec<Node>,
    added: Signal<Added>,
}

impl Default for DataModel {
    fn default() -> Self {
        DataModel::new()
    }
}

impl DataModel {
    /// A model with the six roots, in the order [`Root::all`] gives them, so
    /// node `0..6` are the roots and a fixture can name them by index.
    pub fn new() -> Self {
        let mut nodes = Vec::with_capacity(64);
        for root in Root::all() {
            nodes.push(Node { name: root.name(), root, parent: None });
        }
        DataModel { nodes, added: Signal::new() }
    }

    /// The id of a root.
    pub fn root(&self, root: Root) -> NodeId {
        self.nodes
            .iter()
            .position(|node| node.parent.is_none() && node.root == root)
            .expect("every root exists in a fresh model") as NodeId
    }

    /// Hang a child under `parent`. `None` for a parent that is not a node.
    pub fn child(&mut self, parent: NodeId, name: &'static str) -> Option<NodeId> {
        let parent_node = *self.nodes.get(parent as usize)?;
        let root = parent_node.root;
        let id = self.nodes.len() as NodeId;
        self.nodes.push(Node { name, root, parent: Some(parent) });
        let path = self.path(id).unwrap_or_default();
        self.added.fire(&Added { id, path });
        Some(id)
    }

    /// The root-to-node path, `/`-separated: `Workspace/Street/Car1`.
    pub fn path(&self, id: NodeId) -> Option<String> {
        let mut names = Vec::new();
        let mut cursor = Some(id);
        // A malformed cycle cannot happen through `child`, but the bound keeps
        // a corrupt model from hanging a HUD.
        let mut guard = 0;
        while let Some(current) = cursor {
            let node = self.nodes.get(current as usize)?;
            names.push(node.name);
            cursor = node.parent;
            guard += 1;
            if guard > self.nodes.len() {
                return None;
            }
        }
        names.reverse();
        Some(names.join("/"))
    }

    /// Resolve a path. The first child with the right name wins, which is the
    /// creation order and therefore deterministic.
    pub fn find(&self, path: &str) -> Option<NodeId> {
        let mut parts = path.split('/');
        let first = parts.next()?;
        let mut current = self
            .nodes
            .iter()
            .position(|node| node.parent.is_none() && node.name == first)? as NodeId;
        for part in parts {
            if part.is_empty() {
                return None;
            }
            current = self
                .nodes
                .iter()
                .enumerate()
                .position(|(index, node)| {
                    node.parent == Some(current) && node.name == part && index < self.nodes.len()
                })? as NodeId;
        }
        Some(current)
    }

    /// Children of a node, in creation order.
    pub fn children(&self, parent: NodeId) -> impl Iterator<Item = NodeId> + '_ {
        self.nodes
            .iter()
            .enumerate()
            .filter(move |(_, node)| node.parent == Some(parent))
            .map(|(index, _)| index as NodeId)
    }

    pub fn get(&self, id: NodeId) -> Option<&Node> {
        self.nodes.get(id as usize)
    }

    pub fn len(&self) -> usize {
        self.nodes.len()
    }

    pub fn is_empty(&self) -> bool {
        self.nodes.is_empty()
    }

    /// The signal this model fires when a child is added.
    pub fn added(&mut self) -> &mut Signal<Added> {
        &mut self.added
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_six_roots_are_the_first_six_nodes() {
        let model = DataModel::new();
        assert_eq!(model.len(), 6);
        for (index, root) in Root::all().iter().enumerate() {
            assert_eq!(model.get(index as NodeId).map(|node| node.root), Some(*root));
            assert_eq!(model.path(index as NodeId).as_deref(), Some(root.name()));
            assert_eq!(model.find(root.name()), Some(index as NodeId));
        }
    }

    #[test]
    fn a_child_has_a_path_and_the_path_resolves_back() {
        let mut model = DataModel::new();
        let workspace = model.root(Root::Workspace);
        let street = model.child(workspace, "Street").unwrap();
        let car = model.child(street, "Car1").unwrap();
        assert_eq!(model.path(car).as_deref(), Some("Workspace/Street/Car1"));
        assert_eq!(model.find("Workspace/Street/Car1"), Some(car));
        assert_eq!(model.find("Workspace/Street/Missing"), None);
        assert_eq!(model.children(street).collect::<Vec<_>>(), vec![car]);
        // A root is not a child of anything, and an unknown path is no path.
        assert_eq!(model.children(workspace).collect::<Vec<_>>(), vec![street]);
        assert_eq!(model.find("Nope"), None);
    }

    #[test]
    fn added_fires_once_per_child_in_connection_order() {
        let mut model = DataModel::new();
        let order = std::rc::Rc::new(std::cell::RefCell::new(Vec::new()));
        let first = order.clone();
        let second = order.clone();
        model.added().connect(move |event| first.borrow_mut().push(format!("a:{}", event.path)));
        model.added().connect(move |event| second.borrow_mut().push(format!("b:{}", event.path)));
        let workspace = model.root(Root::Workspace);
        model.child(workspace, "Street").unwrap();
        assert_eq!(
            order.borrow().as_slice(),
            ["a:Workspace/Street", "b:Workspace/Street"]
        );
    }

    #[test]
    fn a_disconnected_listener_is_inert_and_a_stale_connection_is_refused() {
        let mut signal: Signal<u32> = Signal::new();
        let seen = std::rc::Rc::new(std::cell::RefCell::new(Vec::new()));
        let log = seen.clone();
        let kept = signal.connect(move |value| log.borrow_mut().push(*value));
        let dropped_log = seen.clone();
        let dropped = signal.connect(move |value| dropped_log.borrow_mut().push(100 + *value));
        assert_eq!(signal.fire(&1), 2);
        assert!(signal.disconnect(dropped));
        assert!(!signal.disconnect(dropped), "a connection is removed once");
        assert_eq!(signal.len(), 1);
        assert_eq!(signal.fire(&2), 1);
        assert_eq!(seen.borrow().as_slice(), [1, 101, 2]);
        assert!(signal.disconnect(kept));
        assert_eq!(signal.fire(&3), 0);
    }
}
