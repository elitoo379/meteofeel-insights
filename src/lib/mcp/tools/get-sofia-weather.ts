import { defineTool } from "@lovable.dev/mcp-js";

export default defineTool({
  name: "get_sofia_weather",
  title: "Get Sofia weather vs norms",
  description:
    "Return the latest cached Sofia (station 15614) SYNOP observation with 1991-2020 monthly climate normals and anomalies (temperature, pressure, humidity, wind).",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async () => {
    const { getSofiaWeather } = await import("@/lib/weather.functions");
    const result = await (getSofiaWeather as unknown as () => Promise<unknown>)();
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      structuredContent: result as Record<string, unknown>,
    };
  },
});
