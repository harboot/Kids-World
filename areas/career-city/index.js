import { createCollisionGrid } from '../../core/collision-grid.js';
import { paintCanvasTexture, rectangleBounds, SURFACE_GAP } from '../../core/geometry.js';
import { PLAYER_RADIUS } from '../../core/movement.js';
import { createCityBatches } from './batches.js';
import { addSite } from './buildings.js';
import { buildSchool, schoolTraversal, addSchoolCampus, addWestHomes } from './school-campus.js';
import { addSchoolPeople } from './school-people.js';
import { addDaylight } from './daylight.js';
import { addCoastalBackdrop } from './coastal-backdrop.js';
import { addDistrictDecor } from './district-decor.js';
import { services } from './emergency-layout.js';
import { buildEmergencyServices } from './emergency-missions.js';
import { furnishEmergencyStation } from './emergency-stations.js';
import { buildFireStation, fireStationTraversal } from './fire-station.js';
import { buildPoliceStation, policeStationTraversal } from './police-station.js';
import { buildHospital, hospitalTraversal } from './hospital.js';
import { addHospitalStaff } from './hospital-staff.js';
import { addHospitalDecor } from './hospital-decor.js';
import { addInfill } from './infill.js';
import { addMartStaff } from './mart-staff.js';
import { addMartRooftop } from './mart-rooftop.js';
import { addNorthFrontage } from './north-frontage.js';
import { addCedarFrontage } from './cedar-frontage.js';
import { addEastFrontage } from './east-frontage.js';
import { addKoiGarden } from './koi-garden.js';
import { slateRoofTraversal } from './office-rooftop.js';
import { addHarbootPeople } from './office-people.js';
import { createHarbootMission } from './office-mission.js';
import { createCourierMission } from './courier-mission.js';
import { addHarbootLetters } from './office-lettering.js';
import { addLandscapeDetails } from './landscape-details.js';
import { infillLots, park, sites, workplaceLots, worldPoint } from './layout.js';
import { metadata } from './metadata.js';
import { addPark } from './park.js';
import { addPublicSpaces } from './plazas.js';
import { addPocketSpaces } from './pocket-spaces.js';
import { addStreetscape } from './street-furniture.js';
import { addCityLimits, addStreets, addTree } from './streets.js';
import { planCityTrees } from './trees.js';
import { renderTree } from '../../core/objects/trees.js';

export default {
  ...metadata,
  load(context) {
    const { THREE, scene, reducedMotion } = context;
    scene.add(new THREE.HemisphereLight(0xfff6d7, 0x9db5aa, 2.0));
    const sun = new THREE.DirectionalLight(0xffefd2, 2.05);
    sun.position.set(-32, 58, 39);
    scene.add(sun);
    const daylight = addDaylight(THREE, scene, sun.position, metadata.spawn, reducedMotion);

    const { part, finish } = createCityBatches(THREE, scene);
    const obstacles = [];
    const boardGeometry = new THREE.PlaneGeometry();
    const glassGeometry = new THREE.BoxGeometry();
    const lobbyGlass = new THREE.MeshLambertMaterial({color:0x83b6c4,transparent:true,opacity:0.32,depthWrite:false});
    const treeRequests=[];
    const city = { part, board, sign, collide, queueTree:request=>treeRequests.push(request) };

    function collide(x, z, width, depth, height, touches, overlapsVehicle) {
      obstacles.push({
        ...rectangleBounds(x, z, width, depth),
        height,
        staticCollision: true,
        ...(touches && { touches: (px, pz) => touches(px, pz, PLAYER_RADIUS) }),
        ...(overlapsVehicle && { overlapsVehicle }),
      });
    }

    function board(x, y, z, width, height, canvasWidth, canvasHeight, paint, yaw = 0) {
      const map = paintCanvasTexture(THREE, globalThis.document, canvasWidth, canvasHeight, paint);
      if (!map) return;
      const mesh = new THREE.Mesh(boardGeometry, new THREE.MeshBasicMaterial({ map }));
      mesh.position.set(x, y, z);
      mesh.rotation.y = yaw;
      mesh.scale.set(width, height, 1);
      scene.add(mesh);
    }

    function sign(label, color, x, y, z, width, height, canvasWidth = 768, canvasHeight = 120, yaw = 0) {
      board(x, y, z, width, height, canvasWidth, canvasHeight, (ink, w, h) => {
        ink.fillStyle = '#' + color.toString(16).padStart(6, '0');
        ink.fillRect(0, 0, w, h);
        ink.fillStyle = '#fff4db';
        ink.textAlign = 'center';
        ink.textBaseline = 'middle';
        ink.font = '900 ' + Math.round(h * 0.7) + 'px sans-serif';
        ink.lineJoin = 'round';
        ink.lineWidth = h * 0.04;
        ink.strokeStyle = '#243746';
        ink.strokeText(label.toUpperCase(), w / 2, h * 0.52, w * 0.95);
        ink.fillText(label.toUpperCase(), w / 2, h * 0.52, w * 0.95);
      }, yaw);
    }

    function localCity(lot) {
      const sin = Math.sin(lot.yaw);
      const cos = Math.cos(lot.yaw);
      return {
        part(shape, color, x, y, z, width, height, depth, options) {
          const [worldX, worldZ] = worldPoint(lot, x, z);
          part(shape, color, worldX, y, worldZ, width, height, depth, { ...options, yaw: lot.yaw + (options?.yaw ?? 0) });
        },
        lettering(x,y,z,w,h,yaw) {
          const [wx,wz]=worldPoint(lot,x,z);
          addHarbootLetters(THREE,scene,wx,y,wz,w,h,lot.yaw+yaw);
        },
        glaze(x,y,z,w,h,d,yaw=0) {
          const [wx,wz]=worldPoint(lot,x,z);
          const mesh=new THREE.Mesh(glassGeometry,lobbyGlass);
          mesh.position.set(wx,y,wz);mesh.rotation.y=lot.yaw+yaw;mesh.scale.set(w,h,d);
          scene.add(mesh);
        },
        collide(x, z, width, depth, height) {
          const [worldX, worldZ] = worldPoint(lot, x, z);
          const boundWidth = Math.abs(cos) * width + Math.abs(sin) * depth;
          const boundDepth = Math.abs(sin) * width + Math.abs(cos) * depth;
          collide(worldX, worldZ, boundWidth, boundDepth, height, (px, pz, radius) => {
            const dx = px - worldX;
            const dz = pz - worldZ;
            const across = Math.max(0, Math.abs(dx * cos - dz * sin) - width / 2);
            const forward = Math.max(0, Math.abs(dx * sin + dz * cos) - depth / 2);
            return across * across + forward * forward < radius * radius;
          });
        },
        sign(label, color, x, y, z, width, height, canvasWidth, canvasHeight, yaw = 0) {
          const [worldX, worldZ] = worldPoint(lot, x, z);
          sign(label, color, worldX, y, worldZ, width, height, canvasWidth, canvasHeight, lot.yaw + yaw);
        },
      };
    }

    addCoastalBackdrop(THREE,scene,city,metadata.width/2-2);
    addStreets(THREE, scene, city);
    addPark(city, park.x, park.z);
    addPublicSpaces(city);
    let fireStation, policeStation, hospital, hospitalDecor, school;
    for (const lot of workplaceLots) {
      const station = localCity(lot);
      if (lot.id === 'fire-station') {
        fireStation = fireStationTraversal(context, lot, buildFireStation(station));
        continue;
      }
      if (lot.id === 'police-station') {
        policeStation = policeStationTraversal(lot, buildPoliceStation(station));
        continue;
      }
      if (lot.id === 'hospital') {
        hospital = hospitalTraversal(context, lot, buildHospital(station));
        hospitalDecor=addHospitalDecor(THREE,scene,station,lot,reducedMotion);
        continue;
      }
      if(lot.id==='school'){school=schoolTraversal(lot,buildSchool(station,sites.school));continue;}
      addSite(station, sites[lot.id], 0, 0);
      const service = services.find(entry => entry.site === lot.id);
      if (service) furnishEmergencyStation(station, service);
    }
    let slateRoof,harbootPeople,technician;
    let visit;
    function finishedNetwork(){
      if(visit.missionStatus.missions.every(row=>row.complete))context.completeLevel?.('career-city');
    }
    for (const [index, lot] of infillLots.entries()) {
      const result=addInfill(localCity(lot), lot, lot.styleSeed??index);
      if(lot.tower==='slate'){
        slateRoof=slateRoofTraversal(lot,result,{hud:context.hud,reducedMotion});
        technician=createHarbootMission(context,lot,result.datacenter,finishedNetwork);
        harbootPeople=addHarbootPeople(THREE,scene,lot,result.datacenter.floor,reducedMotion);
      }
    }
    addSchoolCampus(city);
    addWestHomes(city);
    addNorthFrontage(city);
    addCedarFrontage(city,localCity);
    addEastFrontage(city);
    const koiGarden=addKoiGarden(THREE,scene,city,{reducedMotion});
    addStreetscape(city, localCity);
    const martLot=infillLots.find(l=>l.display==='sunny-mart');
    const martRoof=addMartRooftop(city,martLot);
    addDistrictDecor(city);
    addPocketSpaces(localCity);
    addLandscapeDetails(city);
    const groves = [
      [-109, -82, 4.8], [-108, -63, 5.7], [-109, -28, 4.9], [-109, 16, 5.8], [-109, 58, 5.4],
      [-76, -105, 5.5], [-48, -106, 4.4], [-19, -107, 6.2], [16, -106, 4.8], [46, -106, 5.1], [77, -106, 5.8],
      [109, -78, 5.8], [109, -43, 4.9], [108, 3, 4.9], [109, 48, 5.8], [108, 82, 5.2],
      [-98, 107, 5.4], [-74, 105, 5.7], [-38, 108, 4.5], [-4, 106, 5.9], [27, 107, 4.9], [69, 105, 5.4], [100, 106, 5.7],
      [-43, -54.5, 5], [-23.7, -55.3, 4.6], [39, -53, 4.3], [55, -31, 4.3],
      [-64, 4, 4.4], [-36, 3, 3.8], [-22, 6, 4.2], [-87, 17, 4.4],
      [13.8, -6.9, 4.8], [-11, 20, 4.1], [57, 7, 4.8], [70, 19, 4.2],
      [68, 54, 4.3], [89, 57, 4.7], [-60, 69, 4.1],
      [-27, 58, 3.8], [-20, 57, 3.6], [-4, 59.2, 3.4], [12, 58.4, 3.9],
    ];
    for (const [index, [x, z, size]] of groves.entries()) addTree(city, x, z, size, index);
    addCityLimits(city, metadata.width / 2 - 2);
    const playerRadius = Math.max(PLAYER_RADIUS, context.playerRadius ?? PLAYER_RADIUS);
    let emergency;
    const courier=createCourierMission(context,martLot,obstacles,playerRadius,()=>!emergency.busy,finishedNetwork);
    const treeAudit=planCityTrees(treeRequests,obstacles);
    for(const t of treeAudit.planted)renderTree(city,t.x,t.z,t.size,t.variant,t.base,t.species);
    const martStaff=addMartStaff(THREE,scene,city,martLot,reducedMotion);
    const hospitalStaff=addHospitalStaff(THREE,scene,workplaceLots.find(l=>l.id==='hospital'),reducedMotion);
    const schoolPeople=addSchoolPeople(THREE,scene,workplaceLots.find(l=>l.id==='school'),reducedMotion);
    finish();

    emergency = buildEmergencyServices({ ...context, bounds: metadata, obstacles, playerRadius,
      canBoardExternal:()=>!courier.busy,
      idleHint:()=>courier.busy?courier.hint:technician.hint+' · '+courier.hint,
      completeLevel: finishedNetwork });
    visit = {
      ...daylight,
      treeAudit,
      stepCameraDamping: 13,
      getGroundHeight: (...args) => Math.max(fireStation.getGroundHeight(...args), policeStation.getGroundHeight(...args), slateRoof.getGroundHeight(...args), koiGarden.getGroundHeight(...args), martRoof.getGroundHeight(...args),hospital.getGroundHeight(...args),school.getGroundHeight(...args)),
      getCeilingHeight: (...args) => Math.min(fireStation.getCeilingHeight(...args), policeStation.getCeilingHeight(...args), slateRoof.getCeilingHeight(...args),martRoof.getCeilingHeight(...args),hospital.getCeilingHeight(...args),school.getCeilingHeight(...args)),
      blocksGround: (...args) => fireStation.blocksGround(...args) || policeStation.blocksGround(...args) || slateRoof.blocksGround(...args) || koiGarden.blocksGround(...args) || martRoof.blocksGround(...args) || martStaff.blocksGround(...args) || hospital.blocksGround(...args) || hospitalStaff.blocksGround(...args) || school.blocksGround(...args) || schoolPeople.blocksGround(...args) || harbootPeople.blocksGround(...args),
      canDropFrom: (...args) => fireStation.canDropFrom(...args) || policeStation.canDropFrom(...args) || hospital.canDropFrom(...args) || school.canDropFrom(...args),
      obstacles,
      collisionGrid: createCollisionGrid(obstacles, { cellSize: 8, radius: playerRadius }),
      update(dt, position) {
        daylight.update(dt, position);
        emergency.update(dt, position);
        fireStation.update(dt);
        slateRoof.update(dt);
        harbootPeople.update(dt,position);
        technician.update(dt,position);
        courier.update(dt,position);
        koiGarden.update(dt,position);
        martStaff.update(dt,position);
        hospitalStaff.update(dt,position);
        schoolPeople.update(dt,position);
        hospital.update(dt,position);
        hospitalDecor.update(dt,position);
      },
    };
    emergency.connect(visit);
    // Copy the array, not the rows: the emergency controller must keep its
    // own three incident definitions and independent completion accounting.
    visit.missionStatus.missions=[...visit.missionStatus.missions,technician.row,courier.row];
    courier.connect(visit);
    visit.interactions.push(fireStation.interaction,...slateRoof.interactions,...technician.interactions,...hospital.interactions);
    const { reset, unload } = visit;
    visit.reset = () => { courier.reset(); technician.reset(); harbootPeople.reset(); schoolPeople.reset(); hospitalDecor.reset(); hospital.reset(); hospitalStaff.reset(); martStaff.reset(); koiGarden.reset(); slateRoof.reset(); fireStation.reset(); reset(); };
    visit.unload = () => { courier.unload(); technician.unload(); hospital.reset(); slateRoof.reset(); fireStation.reset(); unload(); };
    return visit;
  },
};
