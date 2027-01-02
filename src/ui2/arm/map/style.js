import { layers, namedFlavor } from "@protomaps/basemaps"

const LIME = "#cfd13a"
// palette "oliva scuro" dell'app, costruita sopra il flavor dark di Protomaps
const flavor = () => ({ ...namedFlavor("dark"),
  background:"#0d110c", earth:"#121810", park_a:"#172012", park_b:"#172012", wood_a:"#17230f", wood_b:"#17230f", scrub_a:"#161f10", scrub_b:"#161f10",
  water:"#17242d", industrial:"#141a12", school:"#141a12", hospital:"#141a12", pedestrian:"#141a12", zoo:"#141a12", military:"#141a12",
  minor_a:"#2b301f", minor_b:"#2b301f", minor_service:"#252a1b", link:"#2b301f", major:"#3a3f29", highway:"#444a30", other:"#252a1b", railway:"#3a3f29",
  buildings:"#1f261a", boundaries:"#3a3f29", tunnel_other:"#252a1b", tunnel_minor:"#252a1b", tunnel_major:"#2b301f", tunnel_highway:"#2b301f", bridges_minor:"#2b301f", bridges_major:"#3a3f29", bridges_highway:"#444a30", bridges_other:"#252a1b" })

const contourLayers = (srcId) => [
  { id:"ct", type:"line", source:srcId, filter:["!=",["get","idx"],true], paint:{ "line-color":"rgba(176,170,108,.17)", "line-width":.7 } },
  { id:"ct-idx", type:"line", source:srcId, filter:["==",["get","idx"],true], paint:{ "line-color":"rgba(190,182,112,.34)", "line-width":1 } },
]

// Nessun livello con testo: niente font da scaricare, la mappa funziona interamente offline.
export function realStyle(zone){
  const T = zone.tiles
  const sources = { base: T ? { type:"vector", tiles:["btile://basemap/{z}/{x}/{y}"], minzoom:0, maxzoom:T.basemapMaxZoom, attribution:"© OpenStreetMap · Protomaps" }
                           : { type:"vector", url:"pmtiles://basemap.pmtiles", attribution:"© OpenStreetMap · Protomaps" },
    contours:{ type:"geojson", data:{type:"FeatureCollection",features:[]} } }
  const ls = layers("base", flavor(), { lang:"en" }).filter(l=>l.type!=="symbol")
  if(zone.terrain){
    sources.terrain = T ? { type:"raster-dem", tiles:["btile://terrain/{z}/{x}/{y}"], minzoom:0, maxzoom:T.terrainMaxZoom, encoding:"terrarium", tileSize:512, attribution:"© Mapterhorn" }
                        : { type:"raster-dem", url:"pmtiles://terrain.pmtiles", encoding:"terrarium", tileSize:512, attribution:"© Mapterhorn" }
    ls.push({ id:"hill", type:"hillshade", source:"terrain", paint:{ "hillshade-exaggeration":.55, "hillshade-shadow-color":"#000", "hillshade-highlight-color":"rgba(207,209,58,.16)", "hillshade-accent-color":"#000" } })
  }
  ls.push(...contourLayers("contours"))
  return { version:8, sources, layers:ls }
}

export function demoStyle(geo){
  return { version:8,
    sources:{ contours:{type:"geojson",data:geo.contours}, woods:{type:"geojson",data:geo.woods}, river:{type:"geojson",data:geo.river} },
    layers:[
      { id:"bg", type:"background", paint:{ "background-color":"#10150e" } },
      { id:"woods", type:"fill", source:"woods", paint:{ "fill-color":"#1b2a12", "fill-opacity":.7 } },
      ...contourLayers("contours"),
      { id:"river-glow", type:"line", source:"river", paint:{ "line-color":"#2b4658", "line-width":5, "line-opacity":.35, "line-blur":2 } },
      { id:"river", type:"line", source:"river", paint:{ "line-color":"#3f6276", "line-width":2 } },
    ] }
}

export const routeLayers = [
  { id:"route-glow", type:"line", source:"route", layout:{ "line-cap":"round" }, paint:{ "line-color":LIME, "line-width":7, "line-opacity":.18, "line-blur":3 } },
  { id:"route", type:"line", source:"route", paint:{ "line-color":LIME, "line-width":2.6, "line-dasharray":[1.6,1.4] } },
]
