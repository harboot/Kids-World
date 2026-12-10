# Career City emergency services

> Historical reference for the former exploration build. Career City is absent from the current area picker.

Drive an emergency vehicle out of its garage to receive a call. Use the objective marker and Mission HUD to locate the incident. Hospital and Police Station staff can explain how to respond.

- **Firefighter.** Take the engine in Bay 01 and drive into the yellow checkpoint. The automatic cinematic uses the roof cannon to extinguish the fire. After the fire is out, follow the yellow beam back into Bay 01. Parking there finishes the call and unlocks the cab exit. The stairs lead to the second-floor locker room, washroom, dayroom, bunks, and fire pole. The reserve ladder engine and rescue tender are parked display vehicles.
- **Paramedic.** Park with the rear of the ambulance close to the patient. Exit, lift the patient onto the stretcher, then load it. Back into the Hospital ambulance bay or park in the apron and unload. Walk toward Treatment along the green floor line to guide the stretcher to the bed and hand the patient over.
- **Police Officer.** Follow the marker near the Bank. Exit the patrol car, approach the suspect and ask them to stop. The suspect stops and cooperates.

Only one call is active at a time. Each service draws from five authored incidents and avoids immediately repeating the last location in the same visit. Firefighters park their own engine, and the ambulance and patrol car return to their garages at completion. Completing all five Career City professions in one visit earns the area completion badge.

The layout takes cues from Boston Engine 17's two apparatus bays and upper crew rooms, and from Chesapeake Beach Fire Station's upstairs showers and bunks. [Annum Architects](https://www.annumarchitects.com/projects/engine-17-firehouse/) · [HBA Architecture](https://www.hbaonline.com/project/chesapeake-beach-fire-station/)

## Adding a service

Define its incidents in `areas/career-city/emergency-layout.js`. Give each incident a marker position and verify its road access, player approach and any actor route with the area collision grid. Add the matching service model, station props and profession-specific interactions where needed.

Register a definition with `createDynamicMissions` using a unique ID, HUD title, progress total, incident points, and `begin` and `clear` handlers. Keep the definition's actors and effects attached but hidden between calls so restarts reuse the same resources. In the area adapter, start the incident when its vehicle actually moves, call `advance` at milestones and `finish` when the objective is met. Reset the controller on area restart and unload.
