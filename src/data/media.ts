/**
 * Photographs used on the site. To add one, drop the file into
 * public/gallery/ and add an entry to `photos`, in display order.
 */

export type Photo = { src: string; alt: string; caption: string };

export const media = {
  /** Transparent cutout, printed by the terminal's `portrait` command. */
  portrait: "/Profile-fg.png",
};

export const photos: Photo[] = [
  {
    src: "/gallery/sih-team-radar.jpg",
    alt: "Five students standing in a courtyard, the centre one holding a laptop showing RADAR; Anas at far left",
    caption: "Team RADAR after winning the Smart India Hackathon internal round. I'm at far left.",
  },
  {
    src: "/gallery/remics-podium.jpg",
    alt: "Anas at a VIT Chennai podium with two microphones",
    caption: "At the podium, ReMICs.",
  },
  {
    src: "/gallery/club-expo.jpg",
    alt: "A large group of Microsoft Innovations Club members at their Club Expo stall under coloured bunting",
    caption: "Club Expo, with the Microsoft Innovations Club.",
  },
  {
    src: "/gallery/formula1-workshop.jpg",
    alt: "Six students arm in arm in a classroom in front of a whiteboard",
    caption: "After FORMULA1, a workshop session I ran.",
  },
  {
    src: "/Photo.jpg",
    alt: "Anas at a ship's railing at night, lights on the water behind",
    caption: "Off the clock.",
  },
  {
    src: "/projects/rover.png",
    alt: "Top-down view of the warehouse rover simulation with lidar rays",
    caption: "The rover's view of its warehouse: fifteen lidar rays and a goal.",
  },
  {
    src: "/projects/ascii_cam.png",
    alt: "ASCII Cam rendering a webcam feed as characters",
    caption: "ASCII Cam, drawing a webcam feed as text.",
  },
];
