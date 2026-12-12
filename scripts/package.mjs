import { cleanBuildOutputDir,writeAssets,writeRootConfig,writeWorkerConfig } from '@cloudflare/build-output-utils'
import config from '../cloudflare.config.ts'
import {resolve} from 'node:path'
const root=process.cwd()
await cleanBuildOutputDir(root)
await writeWorkerConfig({root,config:config.worker})
await writeAssets({root,sourceDirectory:resolve('dist')})
await writeRootConfig(root,undefined,{mode:"production",isPreview:false})
