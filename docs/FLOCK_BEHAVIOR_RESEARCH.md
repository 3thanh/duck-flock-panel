# Flock behavior research — mapping to duck flock panel spec

Sources consulted include classic steering/flocking models (Reynolds, 1987), empirical flock physics (e.g., starling turning and information transfer), waterfowl ecology summaries (e.g., Ducks Unlimited), and general behavioral ecology on vigilance and edge-mediated movement. The **spec** refers to `AGENT_BRIEF.md` only (no `src/` implementation was audited).

---

## 1. Numbered attributes (literature / credible sources)

1. **Separation (collision avoidance / personal space)** — Individuals steer away from neighbors that are too close so the group does not collapse; central to Reynolds’ boids and many animal aggregation models.
2. **Alignment (velocity / heading matching with neighbors)** — Individuals tend toward the average heading (and often speed) of nearby conspecifics within a perception range.
3. **Cohesion (attraction toward the local group center)** — Individuals steer toward the center of mass (or a perceived “flock centroid”) of neighbors to maintain grouping.
4. **Weighted or role-based attraction to a group reference point** — Real groups often show asymmetric influence (dominant adults, front individuals, or kin clusters pulling cohesion more than others).
5. **Leadership / directional bias from specific individuals or cues** — Movement can be biased by older or experienced individuals, social rank, or external drivers (predator, human, barrier geometry).
6. **Distributed turning and neighbor copying (no single global commander)** — In large bird flocks, turns can propagate through the group via local interactions rather than one permanent leader (e.g., empirical analyses of starling flocks).
7. **Information propagation speed and behavioral inertia** — Observed flock turning can combine rapid spatial propagation of directional change with inertia that smooths individual response (contrasts with instant perfect alignment).
8. **Peripheral initiation of maneuvers** — Individuals at the edge of a group may be more exposed and more likely to initiate or detect changes that then spread inward (context-dependent; prominent in some avian flock studies).
9. **Front–back structure along the movement axis** — In moving groups, position along the travel axis correlates with who influences flow (e.g., herding and coordinated motion studies in other taxa illustrate front–rear asymmetry in influence).
10. **Vigilance and alert postures** — Many birds alternate feeding with head-up scanning; threats trigger alert states and coordinated escape or tightening of the group.
11. **Many-eyes effect and group-size effects on predation risk** — Larger groups can improve detection probability or dilute per-capita risk, changing how much each individual must scan.
12. **Vigilance–foraging trade-off** — Time spent scanning reduces feeding; optimal strategies depend on risk, position in group, and sensory limits.
13. **Juvenile tracking of adults (following, social learning of routes / safe behavior)** — Young waterfowl often benefit from staying near experienced adults for navigation, foraging, and safety (well documented in waterfowl life history and behavior reviews).
14. **Brood cohesion and maternal behavior (slowing, waiting, retrieval)** — Parent birds frequently adjust pace or pause so young can keep up; broods travel as coordinated units.
15. **Within-brood dominance or status ordering** — Sibling hierarchies can affect access to resources and spacing; relationships may persist into later social contexts.
16. **Preferred social associates (affiliative subgroups)** — Many species form non-random associations within larger flocks (kin, prior mates, familiar individuals).
17. **Behavioral contagion (copying activity state)** — Start/stop, vigilance, or movement bursts can spread socially when one individual changes state.
18. **Stragglers / temporary decoupling from the group** — Individuals can fall behind when distracted, feeding, or constrained, then reconnect via faster travel or pathing toward the group.
19. **Loose aggregation vs tight packing (density modulation)** — Real flocks vary from dispersed feeding groups to tight clusters under alarm or in flight.
20. **Boundary- and edge-mediated movement** — Near walls, fences, shorelines, or habitat edges, animals may align with barriers, slow, spread along them, or show attraction/avoidance depending on context (“edge effects” in movement ecology).
21. **Corner and obstacle flow (following the fence line, bottlenecks)** — Groups often elongate or queue along concave boundaries when turning is constrained.
22. **Aerodynamic or hydrodynamic drafting formations (e.g., V flight)** — Migrating waterfowl sometimes use formations that reduce energy cost; distinct from local ground-level herding.
23. **Predator confusion / dilution / synchronous evasion** — Very tight, synchronous motion can function as antipredator behavior; not the same as calm foraging spacing.
24. **Sensory limits and limited attention / neighbor subset tracking** — Empirical work suggests individuals track a limited set of influential neighbors rather than all flockmates at once.

---

## 2. Mapping each attribute to our spec

1. **Separation** — **Implemented (planned).** Brief specifies duck–duck avoidance with slight overlap tolerance, matching separation-style repulsion.
2. **Alignment** — **Partial.** Brief uses flock “Ahead” as mean velocity direction while allowing sideways drift; that is group-level heading coupling, not necessarily local neighbor alignment within a perception radius as in classic boids.
3. **Cohesion** — **Partial.** Brief emphasizes a weighted **centroid** (leader > mama > duckling) rather than a strictly local neighborhood center of mass; same functional role as cohesion but different spatial logic.
4. **Weighted attraction to a reference** — **Implemented (planned).** Role-weighted centroid explicitly encodes asymmetric pull toward the flock’s reference point.
5. **Leadership / directional bias** — **Partial.** Two fixed leaders and mouse velocity biasing provide strong directional influence; this mixes designated leaders with an external cue rather than only experience-based or emergent leadership.
6. **Distributed turning without a commander** — **Not modeled.** Brief centers designated leaders and global flock statistics (centroid, mean velocity) rather than turn initiation propagating purely through local neighbor copying.
7. **Propagation speed + behavioral inertia** — **Partial.** Mouse influence has an explicit **0.25s lag** (inertial smoothing of an external cue); brief does not specify wave-like propagation of turns through the flock as in empirical starling models.
8. **Peripheral initiation** — **Not modeled.** No spec that edge or peripheral ducks preferentially seed direction changes (aside from indirect effects of bounds).
9. **Front–back influence structure** — **Not modeled.** Roles and centroid weights are not described as a continuous front–back leadership gradient along travel direction.
10. **Vigilance / alert** — **Partial.** Animation includes an **alert** state driven by the sim, but the brief does not specify scanning rhythms, predator cues, or a vigilance–foraging time budget.
11. **Many-eyes / group-size risk** — **Not modeled.** Flock size is fixed (~12) with no rule tying detection or safety to group size or neighbor count.
12. **Vigilance–foraging trade-off** — **Not modeled.** No explicit allocation of time between feeding and scanning.
13. **Juvenile following adults** — **Implemented (planned).** Mamas, assigned ducklings, slower juvenile cruise, sprint when mama slows, and catch-up paths mirror following and pace-matching to adults.
14. **Brood cohesion / maternal slowing** — **Implemented (planned).** Mama slows/waits; protective pull strongest to own young; matches parental pacing and cohesion mechanics.
15. **Within-brood dominance** — **Not modeled.** Brief mentions family units and floaters but not peck-order or sibling rank affecting movement.
16. **Preferred associates** — **Implemented (planned).** Random **affinities** create non-random social structure beyond pure physics.
17. **Behavioral contagion** — **Implemented (planned).** Copying pause/go of admired ducks is explicit social contagion of activity state.
18. **Stragglers** — **Implemented (planned).** **Laggard** role with stale centroid, timed distraction, wake conditions, and role-specific catch-up mirrors decoupling and reconnection.
19. **Density modulation (loose vs tight)** — **Partial.** Avoidance and cohesion-like centroid behavior imply some density control, but there is no explicit alarm-driven tightening or feeding-driven dispersion beyond general noise and pauses.
20. **Edge-mediated movement** — **Partial.** Strict rectangular bounds and **spreading along the fence in corners** model barrier-guided flow; not a full habitat edge attraction/avoidance model from movement ecology.
21. **Corner / obstacle flow** — **Implemented (planned).** Corner spreading along the fence line is explicitly specified for rectangular bounds.
22. **Drafting formations (V flight, hydrodynamic lines)** — **Not modeled.** Brief targets a bounded panel and ground-style herding, not migratory flight formations.
23. **Predator confusion / synchronous evasion** — **Not modeled.** No predator entity or explicit synchronized panic maneuver beyond laggard “panic” as an internal wake signal.
24. **Limited attention / subset of neighbors** — **Partial.** Social focus via affinities and admiration for copying implies selective social attention, but the brief does not cap mechanical interactions to “track six neighbors” as in some flock data models.

---

## References (starting points)

- Reynolds, C. W. (1987). *Flocks, Herds, and Schools: A Distributed Behavioral Model.* SIGGRAPH / commonly cited as the boids separation–alignment–cohesion framework.  
- Attanasi, A., et al. (2014). *Information transfer and behavioural inertia in starling flocks.* *Nature Physics* (empirical turning and propagation in starling flocks).  
- Ducks Unlimited. *Understanding Waterfowl: Flocking Together* (popular science summary of social and migratory benefits of waterfowl flocks).  
- Elife / behavioral ecology literature on **vigilance**, scanning, and collective detection in pigeon flocks (e.g., fine-scale tracking studies on visual field use).  
- Movement ecology literature on **edge effects** and boundary-influenced orientation (e.g., PLOS ONE / *Theoretical Ecology* work on patch edges and edge-following).
