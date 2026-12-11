export const scenes = [
  "The Awakening",
  "Behind the Mask",
  "Multiverse Collapse",
  "Worlds Collide",
  "Kingdom of Doom",
  "Doomsday",
];
export const descriptions = [
  "A shadow rises in Latveria. Step inside a six-chapter cinematic journey through the world of Victor von Doom.",
  "Beneath the iron, a machine of extraordinary precision. Scroll to separate the armor and pass between its plates.",
  "The fabric of reality gives way. Follow the fracture as its gravity draws broken worlds into orbit.",
  "Three universes converge. Explore the faces standing at the edge of the incursion.",
  "Beyond the vaulted passage waits an empty throne. An original fan vision of Latveria.",
  "The final threshold. Count down to the theatrical release of Avengers: Doomsday.",
];
export const cast = [
  ["Thor", "Avengers", "Chris Hemsworth"],
  ["Magneto", "X-Men", "Ian McKellen"],
  ["The Thing", "Fantastic Four", "Ebon Moss-Bachrach"],
];
export const num = (n: number) => String(n + 1).padStart(2, "0");
export const progress = { value: 0 };
export const lengths = [1, 2, 1.4, 1, 2.25, 1.7];
export const starts = lengths.map((_, i) =>
  lengths.slice(0, i).reduce((a, b) => a + b, 0),
);


