import { loadPaintedMeshes } from '../core/painted-meshes'
import file from './corner.glb.gz?url'

export function loadModels() {
  return loadPaintedMeshes(file)
}
