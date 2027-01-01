import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const transport = new StdioClientTransport({
  command: "bun",
  args: ["src/mcp/zara-products.server.ts"],
  stderr: "inherit",
});

const client = new Client({
  name: "zara-products-smoke-test",
  version: "1.0.0",
});

await client.connect(transport);

try {
  const tools = await client.listTools();
  const toolNames = tools.tools.map((tool) => tool.name);
  const expectedTools = ["list_products", "get_product", "search_products"];
  const missingTools = expectedTools.filter((toolName) => !toolNames.includes(toolName));

  if (missingTools.length > 0) {
    throw new Error(`Missing MCP tools: ${missingTools.join(", ")}`);
  }

  const [listResult, searchResult, detailResult] = await Promise.all([
    client.callTool({ name: "list_products", arguments: { limit: 2 } }),
    client.callTool({
      name: "search_products",
      arguments: { query: "vestido", color: "azul", limit: 3 },
    }),
    client.callTool({ name: "get_product", arguments: { id: "548714046" } }),
  ]);
  if (listResult.isError || searchResult.isError || detailResult.isError) {
    throw new Error("An MCP tool returned an error");
  }

  console.log("MCP tools:", toolNames.join(", "));
  console.log("list_products:", listResult.content);
  console.log("search_products:", searchResult.content);
  console.log("get_product:", detailResult.content);
  console.log("Zara MCP smoke test passed.");
} finally {
  await client.close();
}
