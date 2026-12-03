import type { StudyPack } from "@/lib/types";

// Test-only fixture. Never import this from app/, components/, or hooks/.
// UI code must always go through the real /api/generate route.
export const MOCK_STUDY_PACK: StudyPack = {
  summary:
    "The water cycle is the continuous movement of water between the atmosphere, land, and oceans. Energy from the sun drives evaporation and transpiration, while gravity and atmospheric circulation return water to the surface as precipitation. This cycle redistributes fresh water and shapes weather and climate around the world.",
  keyConcepts: [
    {
      term: "Evaporation",
      definition:
        "Liquid water absorbs heat and changes into water vapor, mostly from oceans, lakes, and rivers.",
    },
    {
      term: "Transpiration",
      definition:
        "Water vapor leaves plants through small openings in their leaves, adding moisture to the air.",
    },
    {
      term: "Condensation",
      definition:
        "Water vapor cools and changes back into tiny liquid droplets, forming clouds and fog.",
    },
    {
      term: "Precipitation",
      definition:
        "Water falls from clouds as rain, snow, sleet, or hail and returns to the surface.",
    },
    {
      term: "Runoff",
      definition:
        "Water flows across land toward streams, rivers, and oceans, often carrying dissolved materials.",
    },
  ],
  quiz: [
    {
      question: "Which process turns liquid water into water vapor?",
      options: ["Condensation", "Evaporation", "Precipitation", "Runoff"],
      answerIndex: 1,
      explanation:
        "Evaporation is the change from liquid to gas. Heat from the sun gives water molecules enough energy to escape into the air.",
    },
    {
      question: "What role do plants play in the water cycle?",
      options: [
        "They store all of the world's fresh water.",
        "They release water vapor through transpiration.",
        "They turn water vapor directly into rain.",
        "They prevent water from condensing.",
      ],
      answerIndex: 1,
      explanation:
        "Plants absorb water through their roots and release water vapor through tiny leaf openings called stomata. This process is transpiration.",
    },
    {
      question: "Clouds form when water vapor…",
      options: [
        "heats up and rises.",
        "cools and condenses into droplets.",
        "freezes into ice immediately.",
        "sinks into the soil.",
      ],
      answerIndex: 1,
      explanation:
        "As moist air rises, it cools. Water vapor then condenses onto tiny particles, forming the droplets that make up clouds.",
    },
    {
      question: "Which statement about precipitation is correct?",
      options: [
        "It only occurs as rain.",
        "It returns water from the atmosphere to the surface.",
        "It happens only over oceans.",
        "It is the same process as evaporation.",
      ],
      answerIndex: 1,
      explanation:
        "Precipitation includes rain, snow, sleet, and hail. All of these forms move water from clouds back to Earth's surface.",
    },
    {
      question: "Why is runoff important to the water cycle?",
      options: [
        "It moves water across land toward rivers and oceans.",
        "It creates new water molecules.",
        "It stops evaporation from happening.",
        "It removes all salt from ocean water.",
      ],
      answerIndex: 0,
      explanation:
        "Runoff carries water over the land and into waterways, eventually returning much of it to the oceans where the cycle continues.",
    },
  ],
};
