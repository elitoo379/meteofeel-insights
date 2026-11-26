import { defineMcp } from "@lovable.dev/mcp-js";
import getSofiaWeatherTool from "./tools/get-sofia-weather";

export default defineMcp({
  name: "meteomedic-mcp",
  title: "MeteoMedic MCP",
  version: "0.1.0",
  instructions:
    "Tools for MeteoMedic — an anonymous meteosensitivity study in Sofia. Use `get_sofia_weather` for current Sofia conditions vs 1991-2020 norms. Survey data is not exposed.",
  tools: [getSofiaWeatherTool],
});
