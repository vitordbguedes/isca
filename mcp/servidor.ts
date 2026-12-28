#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { criarServidor } from './ferramentas.ts'

await criarServidor().connect(new StdioServerTransport())
