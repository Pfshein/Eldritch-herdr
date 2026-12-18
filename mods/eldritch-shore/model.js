// Pure state/placement functions; no Herdr dependency.
export const statusOrder = ["idle","working","blocked","done","error"];

export function agentDisplayName(agent, terminal, tab, pane) {
  const explicitName = agent?.pane_name || pane?.name || (tab?.named && tab.name);
  if (explicitName) return explicitName;
  // Older snapshots can contain tab_name without the tab's explicit-name flag.
  const candidates = [
    !tab && agent?.tab_name, terminal?.name,
    agent?.program?.name, terminal?.program?.name, pane?.program?.name,
    agent?.app, terminal?.report?.app, pane?.app, terminal?.template,
    agent?.title, pane?.title
  ];
  return candidates.find(name => typeof name === "string" && name.trim() && !/^\d+$/.test(name.trim()))
    || (terminal?.parent ? "Subagent" : "Cultist");
}

// The map supplies one space. The sidebar supplies every space in display order.
// A listed terminal always belongs to its own space, even if it has a parent.
function rosterFor(spaces, list, terminals) {
  const tabs = new Map(spaces.map(s => [s.id, new Map((s.tabs ?? []).map(tab => [tab.id,tab]))]));
  const raw = new Map(terminals.map(t => [t.address,t]));
  const listed = new Set(list.map(a => a.address));
  const children = new Map();
  for (const t of terminals) {
    if (!t.parent || t.state !== "live" || listed.has(t.address)) continue;
    if (!children.has(t.parent)) children.set(t.parent, []);
    children.get(t.parent).push(t);
  }

  const result = new Map();
  function add(space, t, a) {
    const status = t?.status === "error" ? "error" : a?.status ?? t?.status;
    if (!statusOrder.includes(status)) return;
    const address = a?.address ?? t.address;
    const name = agentDisplayName(a, t, tabs.get(space).get(a?.tab));
    result.set(address, {address, status, name, space, parent:t?.parent ?? null, pane:a?.pane ?? null});
  }
  for (const a of list) {
    if (!tabs.has(a.space)) continue;
    const t = raw.get(a.address);
    if (t && t.state !== "live") continue;
    add(a.space,t,a);
  }
  // Map iteration visits newly appended helpers, including nested descendants.
  for (const parent of result.values()) {
    for (const t of children.get(parent.address) ?? []) {
      if (!result.has(t.address)) add(parent.space,t,null);
    }
  }
  return [...result.values()];
}

export function collectAgents(list, terminals, spaceId, tabs = []) {
  if (!spaceId) return [];
  return rosterFor([{id:spaceId, tabs}], list, terminals)
    .sort((a,b) => a.address.localeCompare(b.address));
}

const urgency = {error:5, blocked:4, done:3, working:2, idle:1};

export function sidebarAgents(spaces, list, terminals, grouped = false) {
  const source = new Map(list.map(a => [a.address,a]));
  const order = new Map(spaces.map((s,i) => [s.id,i]));
  const roster = rosterFor(spaces, list, terminals);
  return roster.sort((a,b) => {
    const left = source.get(a.address), right = source.get(b.address);
    const pins = Number(Boolean(right?.pinned)) - Number(Boolean(left?.pinned));
    if (pins) return pins;
    if (grouped) return order.get(a.space) - order.get(b.space);
    return urgency[b.status] - urgency[a.status] || (right?.seq ?? 0) - (left?.seq ?? 0);
  });
}

export function assignSlots(agents, zones, previous = {}) {
  const next = Object.create(null);
  const used = Object.fromEntries(statusOrder.map(s=>[s,new Set()]));
  for(const a of agents) {
    const old=previous[a.address];
    if(old && old.status===a.status && Number.isInteger(old.index) && old.index>=0 && !used[a.status].has(old.index)) {
      next[a.address]={status:a.status,index:old.index};
      used[a.status].add(old.index);
    }
  }
  for(const a of agents) {
    if(next[a.address]) continue;
    let index=0;
    while(used[a.status].has(index)) index++;
    used[a.status].add(index);
    next[a.address]={status:a.status,index};
  }
  // Compact a zone only when it would leave a completely empty page.
  for(const s of statusOrder) {
    const cap=zones[s].length;
    const indices=agents.filter(a=>a.status===s).map(a=>a.address).sort((a,b)=>next[a].index-next[b].index);
    const occupied=new Set(indices.map(a=>next[a].index));
    const maxPages=Math.ceil(indices.length/cap);
    for(const a of indices) {
      if(next[a].index<maxPages*cap) continue;
      let i=0;while(occupied.has(i)) i++;
      occupied.delete(next[a].index);occupied.add(i);next[a].index=i;
    }
  }
  return next;
}

export function pageCount(slots,zones) {
  return Math.max(1,...Object.values(slots).map(s=>Math.floor(s.index/zones[s.status].length)+1));
}

export function visibleAgents(agents,slots,zones,page) {
  return agents.flatMap(a=>{
    const slot=slots[a.address];
    if(!slot)return [];
    const points=zones[slot.status];
    if(Math.floor(slot.index/points.length)!==page)return [];
    return [{...a,point:points[slot.index%points.length]}];
  }).sort((a,b)=>a.point[1]-b.point[1]);
}

