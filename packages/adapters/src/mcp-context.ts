import type { Assessments, GuestAssessments, Principal } from '@ai-ireland/application';
import type { ClientReport, MetricEvent } from '@ai-ireland/contracts';
import type { CallToolResult, RegisteredTool } from '@modelcontextprotocol/server';
import type { createRequestStateCodec, McpServer } from '@modelcontextprotocol/server';
export interface McpOptions {
  guests?: GuestAssessments;
  nativeStateSecret?: string;
  recordClient?: (report: ClientReport) => void;
  recordEvent?: (event: MetricEvent) => void;
  html: string;
  origin: string;
  uiOrigin: string;
  principal: Principal | null;
  assessments: Assessments;
}
export interface McpRegistration {
  options: McpOptions;
  server: McpServer;
  registrations: Map<string, RegisteredTool>;
  principal: Principal | null;
  assessments: Assessments;
  origin: string;
  uiOrigin: string;
  html: string;
  uiUri: string;
  codec: ReturnType<typeof createRequestStateCodec> | undefined;
  withPreferences: (result: CallToolResult) => Promise<CallToolResult>;
  renderGuidance: string;
}
