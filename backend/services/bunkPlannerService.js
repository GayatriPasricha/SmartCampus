const REQUIRED_ATTENDANCE_RATIO = 0.75;

/**
 * Computes Smart Bunk Planner metrics using integer-safe arithmetic.
 * @param {number} attended
 * @param {number} conducted
 */
function calculateBunkPlan(attended, conducted) {
  if (conducted <= 0) {
    return {
      attended: 0,
      conducted: 0,
      missed: 0,
      currentPercentage: 0,
      requiredPercentage: 75,
      status: 'NO_CLASSES',
      statusLabel: 'No classes conducted yet',
      classesToAttend: 0,
      classesCanMiss: 0,
      projectedPercentage: 0,
      guidance: 'Attendance tracking will begin once classes are conducted.',
    };
  }

  const missed = conducted - attended;
  const currentPercentage = parseFloat(((attended / conducted) * 100).toFixed(2));

  if (currentPercentage < 75) {
    // Solve (attended + x) / (conducted + x) >= 0.75  =>  x >= 3*conducted - 4*attended
    const classesToAttend = Math.max(1, Math.ceil(3 * conducted - 4 * attended));
    const projectedPercentage = parseFloat(
      (((attended + classesToAttend) / (conducted + classesToAttend)) * 100).toFixed(2)
    );

    return {
      attended,
      conducted,
      missed,
      currentPercentage,
      requiredPercentage: 75,
      status: 'BELOW_THRESHOLD',
      statusLabel: 'Below 75% Requirement',
      classesToAttend,
      classesCanMiss: 0,
      projectedPercentage,
      guidance: `You are below the 75% minimum requirement. Attend the next ${classesToAttend} consecutive ${
        classesToAttend === 1 ? 'class' : 'classes'
      } to recover to ${projectedPercentage}%.`,
    };
  }

  // Solve attended / (conducted + x) >= 0.75  =>  x <= (4*attended - 3*conducted) / 3
  const classesCanMiss = Math.max(0, Math.floor((4 * attended - 3 * conducted) / 3));
  const projectedPercentage = parseFloat(
    ((attended / (conducted + classesCanMiss)) * 100).toFixed(2)
  );

  const isExact = currentPercentage === 75;

  return {
    attended,
    conducted,
    missed,
    currentPercentage,
    requiredPercentage: 75,
    status: isExact ? 'AT_THRESHOLD' : 'ABOVE_THRESHOLD',
    statusLabel: isExact ? 'Exactly at 75% Requirement' : 'Above 75% Requirement',
    classesToAttend: 0,
    classesCanMiss,
    projectedPercentage,
    guidance:
      classesCanMiss > 0
        ? `You can miss up to ${classesCanMiss} upcoming ${
            classesCanMiss === 1 ? 'class' : 'classes'
          } and still maintain ${projectedPercentage}% attendance.`
        : 'You are right on the boundary. Attending the next class is recommended to stay above 75%.',
  };
}

module.exports = {
  REQUIRED_ATTENDANCE_RATIO,
  calculateBunkPlan,
};
