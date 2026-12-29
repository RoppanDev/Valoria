export class VisibilityCuller {
  constructor(settings = {}) {
    this.hideDistance = settings.hideDistance ?? 75;
    this.showDistance = settings.showDistance ?? 68;
    this.nearDistance = settings.nearDistance ?? 28;
    this.mediumDistance = settings.mediumDistance ?? 52;
    this.alwaysCheckDistance = settings.alwaysCheckDistance ?? 6;
    this.aggroActiveDistance = settings.aggroActiveDistance ?? 12;
    this.hiddenHitsRequired = settings.hiddenHitsRequired ?? 3;
    this.maxOcclusionChecksPerFrame = settings.maxOcclusionChecksPerFrame ?? 20;

    this.boxOccluders = [];
    this.cylinderOccluders = [];
    this.rotationIndex = 0;
    this.lastStats = { total: 0, visible: 0, hidden: 0, tierNear: 0, tierMedium: 0, tierFar: 0 };
  }

  resetOccluders() {
    this.boxOccluders.length = 0;
    this.cylinderOccluders.length = 0;
  }

  addBox({ x, z, halfWidth, halfDepth, height, rotationY = 0, baseY = 0, shrinkMargin = 0.25 }) {
    const halfW = Math.max(0.1, halfWidth - shrinkMargin);
    const halfD = Math.max(0.1, halfDepth - shrinkMargin);
    this.boxOccluders.push({
      x,
      z,
      halfW,
      halfD,
      cosY: Math.cos(rotationY),
      sinY: Math.sin(rotationY),
      baseY,
      topY: baseY + height,
    });
  }

  addCylinder({ x, z, radius, height, baseY = 0 }) {
    const safeRadius = Math.max(0.08, radius);
    this.cylinderOccluders.push({
      x,
      z,
      radius: safeRadius,
      radiusSquared: safeRadius * safeRadius,
      baseY,
      topY: baseY + height,
    });
  }

  loadWorldOccluders(village, worldOccluders = null) {
    this.resetOccluders();

    if (worldOccluders) {
      for (const box of worldOccluders.boxes ?? []) this.addBox(box);
      for (const cylinder of worldOccluders.cylinders ?? []) this.addCylinder(cylinder);
      return;
    }

    if (!village) return;

    if (village.castle) {
      this.addBox({ x: village.castle.x, z: village.castle.z, halfWidth: 12.0, halfDepth: 10.2, height: 15.8, rotationY: village.castle.rotY ?? 0 });
    }
    if (village.blacksmith) {
      this.addBox({ x: village.blacksmith.x, z: village.blacksmith.z, halfWidth: 2.8, halfDepth: 2.5, height: 6.2, rotationY: village.blacksmith.rotY ?? 0 });
    }
    if (village.alchemy) {
      this.addBox({ x: village.alchemy.x, z: village.alchemy.z, halfWidth: 2.8, halfDepth: 2.5, height: 6.2, rotationY: village.alchemy.rotY ?? 0 });
    }
    for (const house of village.houses ?? []) {
      this.addBox({
        x: house.x,
        z: house.z,
        halfWidth: house.w * 0.5,
        halfDepth: house.d * 0.5,
        height: house.h,
        rotationY: house.rotY ?? 0,
      });
    }
  }

  _boxBlocksSegment(ax, ay, az, bx, by, bz, box) {
    const adx = ax - box.x;
    const adz = az - box.z;
    const bdx = bx - box.x;
    const bdz = bz - box.z;

    const aLx = adx * box.cosY - adz * box.sinY;
    const aLz = adx * box.sinY + adz * box.cosY;
    const bLx = bdx * box.cosY - bdz * box.sinY;
    const bLz = bdx * box.sinY + bdz * box.cosY;
    const dx = bLx - aLx;
    const dz = bLz - aLz;

    let tEnter = -Infinity;
    let tExit = Infinity;

    if (Math.abs(dx) < 1e-8) {
      if (aLx < -box.halfW || aLx > box.halfW) return false;
    } else {
      let t1 = (-box.halfW - aLx) / dx;
      let t2 = (box.halfW - aLx) / dx;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tEnter = Math.max(tEnter, t1);
      tExit = Math.min(tExit, t2);
      if (tEnter > tExit) return false;
    }

    if (Math.abs(dz) < 1e-8) {
      if (aLz < -box.halfD || aLz > box.halfD) return false;
    } else {
      let t1 = (-box.halfD - aLz) / dz;
      let t2 = (box.halfD - aLz) / dz;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tEnter = Math.max(tEnter, t1);
      tExit = Math.min(tExit, t2);
      if (tEnter > tExit) return false;
    }

    if (!(tEnter > 0 && tExit < 1)) return false;

    const yEnter = ay + tEnter * (by - ay);
    const yExit = ay + tExit * (by - ay);
    return Math.min(yEnter, yExit) <= box.topY && Math.max(yEnter, yExit) >= box.baseY;
  }

  _cylinderBlocksSegment(ax, ay, az, bx, by, bz, cylinder) {
    const dx = bx - ax;
    const dz = bz - az;
    const a = dx * dx + dz * dz;
    if (a < 1e-8) return false;

    const fx = ax - cylinder.x;
    const fz = az - cylinder.z;
    const b = fx * dx + fz * dz;
    const c = fx * fx + fz * fz - cylinder.radiusSquared;
    const discriminant = b * b - a * c;
    if (discriminant <= 0) return false;

    const root = Math.sqrt(discriminant);
    const tEnter = (-b - root) / a;
    const tExit = (-b + root) / a;
    if (!(tEnter > 0 && tExit < 1)) return false;

    const yEnter = ay + tEnter * (by - ay);
    const yExit = ay + tExit * (by - ay);
    return Math.min(yEnter, yExit) <= cylinder.topY && Math.max(yEnter, yExit) >= cylinder.baseY;
  }

  isPointOccluded(cameraPosition, targetPosition) {
    const cx = cameraPosition.x;
    const cy = cameraPosition.y;
    const cz = cameraPosition.z;
    const tx = targetPosition.x;
    const ty = targetPosition.y;
    const tz = targetPosition.z;

    for (const box of this.boxOccluders) {
      if (this._boxBlocksSegment(cx, cy, cz, tx, ty, tz, box)) return true;
    }
    for (const cylinder of this.cylinderOccluders) {
      if (this._cylinderBlocksSegment(cx, cy, cz, tx, ty, tz, cylinder)) return true;
    }
    return false;
  }

  update(camera, entities) {
    if (!camera || !Array.isArray(entities) || entities.length === 0) return;

    camera.updateMatrixWorld();
    const elements = camera.matrixWorld.elements;
    const forwardX = -elements[8];
    const forwardY = -elements[9];
    const forwardZ = -elements[10];
    const forwardLength = Math.hypot(forwardX, forwardY, forwardZ) || 1;
    const fX = forwardX / forwardLength;
    const fY = forwardY / forwardLength;
    const fZ = forwardZ / forwardLength;

    const sideLength = Math.hypot(-fZ, fX);
    const sideX = sideLength > 1e-4 ? -fZ / sideLength : 1;
    const sideZ = sideLength > 1e-4 ? fX / sideLength : 0;

    const verticalHalf = (camera.fov * Math.PI) / 360;
    const horizontalHalf = Math.atan(Math.tan(verticalHalf) * (camera.aspect || 1.777));
    const diagonalHalf = Math.acos(Math.max(-1, Math.min(1, Math.cos(verticalHalf) * Math.cos(horizontalHalf))));
    const viewCos = Math.cos(Math.min(Math.PI * 0.49, diagonalHalf + 0.24));

    const count = entities.length;
    const checks = Math.min(this.maxOcclusionChecksPerFrame, count);
    const start = this.rotationIndex % count;
    let remainingChecks = checks;

    for (let step = 0; step < count; step++) {
      const index = (start + step) % count;
      const entity = entities[index];
      if (!entity._cull) {
        entity._cull = { visible: true, hiddenHits: 0, occluded: false, aiTier: 0, castShadow: false };
      }

      const status = entity._cull;
      if (!entity.alive) {
        status.visible = false;
        status.aiTier = 2;
        status.castShadow = false;
        if (entity.mesh) entity.mesh.visible = false;
        continue;
      }

      const height = entity.height ?? 1.7;
      const radius = entity.radius ?? entity.def?.radius ?? 0.45;
      const x = entity.x ?? entity.mesh?.position.x ?? 0;
      const y = entity.y ?? 0;
      const z = entity.z ?? entity.mesh?.position.z ?? 0;
      const dx = x - camera.position.x;
      const dy = y + height * 0.5 - camera.position.y;
      const dz = z - camera.position.z;
      const squaredDistance = dx * dx + dy * dy + dz * dz;

      const distanceLimit = status.visible ? this.hideDistance : this.showDistance;
      if (squaredDistance > distanceLimit * distanceLimit) {
        status.visible = false;
        status.occluded = false;
        status.hiddenHits = 0;
        status.aiTier = 2;
        status.castShadow = false;
        if (entity.mesh) entity.mesh.visible = false;
        continue;
      }

      let inView = true;
      if (squaredDistance > this.alwaysCheckDistance * this.alwaysCheckDistance) {
        const distance = Math.sqrt(squaredDistance) || 1;
        const dot = (dx * fX + dy * fY + dz * fZ) / distance;
        if (dot < viewCos) inView = false;
      }

      if (!inView) {
        status.visible = false;
        status.aiTier = squaredDistance <= this.aggroActiveDistance * this.aggroActiveDistance ? 0 : 2;
        status.castShadow = false;
        if (entity.mesh) entity.mesh.visible = false;
        continue;
      }

      if (remainingChecks > 0 && squaredDistance > this.alwaysCheckDistance * this.alwaysCheckDistance) {
        remainingChecks--;

        const headOccluded = this.isPointOccluded(camera.position, {
          x,
          y: y + height * 0.85,
          z,
        });
        let fullyOccluded = false;

        if (headOccluded) {
          const leftOccluded = this.isPointOccluded(camera.position, {
            x: x - sideX * radius,
            y: y + height * 0.55,
            z: z - sideZ * radius,
          });
          if (leftOccluded) {
            fullyOccluded = this.isPointOccluded(camera.position, {
              x: x + sideX * radius,
              y: y + height * 0.55,
              z: z + sideZ * radius,
            });
          }
        }

        if (fullyOccluded) {
          status.hiddenHits++;
          if (status.hiddenHits >= this.hiddenHitsRequired) status.occluded = true;
        } else {
          status.hiddenHits = 0;
          status.occluded = false;
        }
      } else if (squaredDistance <= this.alwaysCheckDistance * this.alwaysCheckDistance) {
        status.hiddenHits = 0;
        status.occluded = false;
      }

      status.visible = !status.occluded;
      if (entity.mesh) entity.mesh.visible = status.visible;

      const distance = Math.sqrt(squaredDistance);
      if (!status.visible) {
        status.aiTier = distance <= this.aggroActiveDistance ? 0 : 2;
        status.castShadow = false;
      } else if (distance <= this.nearDistance) {
        status.aiTier = 0;
        status.castShadow = true;
      } else if (distance <= this.mediumDistance) {
        status.aiTier = 1;
        status.castShadow = false;
      } else {
        status.aiTier = 1;
        status.castShadow = false;
      }
    }

    this.rotationIndex = (start + checks) % count;

    let visible = 0;
    let tierNear = 0;
    let tierMedium = 0;
    let tierFar = 0;
    for (const entity of entities) {
      if (!entity.alive) continue;
      const status = entity._cull;
      if (status?.visible) visible++;
      if (status?.aiTier === 0) tierNear++;
      else if (status?.aiTier === 1) tierMedium++;
      else if (status?.aiTier === 2) tierFar++;
    }

    const stats = {
      total: count,
      visible,
      hidden: count - visible,
      tierNear,
      tierMedium,
      tierFar,
    };
    this.lastStats = stats;
    return stats;
  }
}
