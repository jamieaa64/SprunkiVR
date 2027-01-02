// One scene metre across the track. Service mileage and timetable speeds
// still use their own longitudinal conversion (rail-engines). Keep saved
// walker, platform and multiplayer positions in their original coordinates.
export const breadth = 1.45
export const gauge = 1.435
export const headWidth = .085
export const railCentre = (gauge + headWidth) / 2
export const tread = railCentre / breadth
export const capWidth = headWidth / breadth

// Leave a central aisle and a little space for trim by each window.
export const banks = [.484, .814]
export const pairedSeats = style => ['pacific', 'local', 'swift', 'electric', 'express', 'steam'].includes(style)
