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

export function collectAgents(list, terminals, spaceId, tabs = []) {
  if (!spaceId) return [];
  const raw = new Map(terminals.map(t => [t.address,t]));
  const listed = new Map(list.map(a => [a.address,a]));
  const tabsById = new Map(tabs.map(tab => [tab.id, tab]));
  const result = new Map();
  const statusOf = (t,a) => t?.status === "error" ? "error" : a?.status ?? t?.status;
  const put = (t,a) => {
    const status = statusOf(t,a);
    if (!statusOrder.includes(status)) return false;
    const address = a?.address ?? t.address;
    const name = agentDisplayName(a, t, tabsById.get(a?.tab));
    result.set(address, {address, status, name, parent:t?.parent ?? null, pane:a?.pane ?? null});
    return true;
  };
  for (const a of list) {
    if (a.space !== spaceId) continue;
    const t=raw.get(a.address);
    if (t && t.state !== "live") continue;
    put(t,a);
  }
  // Descendants without their own pane inherit the parent's space.
  // Never import a visible agent belonging to another space.
  let changed=true;
  while(changed) {
    changed=false;
    for(const t of terminals) {
      if(t.state !== "live" || result.has(t.address) || listed.has(t.address) || !result.has(t.parent)) continue;
      if(put(t,null)) changed=true;
    }
  }
  return [...result.values()].sort((a,b)=>a.address.localeCompare(b.address));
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

