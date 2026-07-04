import { defineMcp } from "@lovable.dev/mcp-js";
import getSofiaWeatherTool from "./tools/get-sofia-weather";
import getSurveyStatsTool from "./tools/get-survey-stats";

export default defineMcp({
  name: "meteopulse-mcp",
  title: "MeteoPulse MCP",
  version: "0.1.0",
  instructions:
    "Tools for MeteoPulse — an anonymous meteosensitivity study in Sofia. Use `get_sofia_weather` for current Sofia conditions vs 1991-2020 norms, and `get_survey_stats` for anonymized aggregate survey statistics.",
  tools: [getSofiaWeatherTool, getSurveyStatsTool],
});
