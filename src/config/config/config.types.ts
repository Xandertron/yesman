export interface DiscordConfig {
  token: string;
  clientId: string;
  monitoredChannels: string[];
  exemptRoles: string[];
  exemptUsers: string[];
  logChannelId?: string;
}

export interface OllamaConfig {
  host: string;
  model: string;
  apiKey?: string;
}

export interface Config {
  discord: DiscordConfig;
  ollama: OllamaConfig;
  contextWindow: number;
}

export interface RawConfigInput {
  discord: {
    token: string | undefined;
    clientId: string | undefined;
    monitoredChannels: string[];
    exemptRoles: string[];
    exemptUsers: string[];
    logChannelId?: string | undefined;
  };
  ollama: {
    host: string;
    model: string;
    apiKey?: string | undefined;
  };
  contextWindow: number;
}
