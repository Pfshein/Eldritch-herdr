import test from "node:test";
import assert from "node:assert/strict";
import { collectAgents, sidebarAgents } from "../mods/eldritch-shore/model.js";

const spaces = [
  {id:"a", name:"App", active:true, tabs:[{id:"1", named:true, name:"UI"}]},
  {id:"b", name:"Server", tabs:[{id:"1", named:true, name:"API"}]},
];
const local = {space:"a", address:"t1", pane:"p1", tab:"1", status:"working"};
const remote = {space:"b", address:"vps/t1", pane:"p2", tab:"1", status:"done"};
const addresses = rows => rows.map(a => a.address);

test("the register includes background agents while the map follows the selected space", () => {
  const agents = [local,remote];
  const rows = sidebarAgents(spaces, agents, []);
  assert.deepEqual(rows.map(a => [a.space,a.name,a.pane]), [["b","API","p2"],["a","UI","p1"]]);
  assert.deepEqual(addresses(collectAgents(agents, [], "a")), ["t1"]);
  assert.deepEqual(addresses(collectAgents(agents, [], "b")), ["vps/t1"]);
  assert.deepEqual(collectAgents(agents, [], null), []);
  const seen = sidebarAgents(spaces, [local,{...remote,status:"idle"}], []);
  assert.deepEqual(addresses(seen), ["t1","vps/t1"]);
});

test("nested helpers inherit their parent's space, kept helpers use their own pane once", () => {
  const terminals = [
    {address:"vps/t3",parent:"vps/t2",state:"live",status:"blocked"},
    {address:"vps/t2",parent:"vps/t1",state:"live",status:"working"},
    {address:"t1",parent:"vps/t1",state:"live",status:"working"},
    {address:"vps/t4",parent:"vps/t1",state:"exited",status:"error"},
    {address:"t5",parent:"gone",state:"live",status:"done"},
  ];
  const rows = sidebarAgents(spaces, [local,remote], terminals);
  assert.deepEqual(rows.map(a => [a.address,a.space,a.pane]), [
    ["vps/t3","b",null], ["vps/t1","b","p2"], ["t1","a","p1"], ["vps/t2","b",null],
  ]);
  assert.deepEqual(addresses(collectAgents([local,remote], terminals, "b")), ["vps/t1","vps/t2","vps/t3"]);
});

test("priority respects pins and terminal errors, grouped order follows Spaces", () => {
  const list = [remote, local, {...local,address:"t3",status:"blocked"},
    {...remote,address:"vps/t4",status:"idle",pinned:true},
    {...local,address:"t5",status:"blocked"}, {...remote,address:"vps/t6"}];
  const terminals = [{address:"t5",state:"live",status:"error"},{address:"vps/t6",state:"exited"}];
  const rows = sidebarAgents(spaces, list, terminals);
  assert.deepEqual(rows.map(a => a.status), ["idle","error","blocked","done","working"]);
  assert.deepEqual(addresses(sidebarAgents(spaces, list, terminals, true)),
    ["vps/t4","t1","t3","t5","vps/t1"]);
});
