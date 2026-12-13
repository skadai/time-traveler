import { loadPaintedMeshes } from '../core/painted-meshes'
import { asset } from './media'

// Hero props sculpted in Blender (scripts/lampkeeper/props.py): the harbour ships and the book chest.
export let prop: Awaited<ReturnType<typeof loadPaintedMeshes>>
export async function loadProps() { prop = await loadPaintedMeshes(asset('props.glb.gz')) }
