components { id: "co" component: "/main/shelf.collisionobject" }
embedded_components {
  id: "sprite"
  type: "sprite"
  data:
  "default_animation: \"square\"\n"
  "material: \"/builtins/materials/sprite.material\"\n"
  "textures { sampler: \"texture_sampler\" texture: \"/assets/game.atlas\" }\n"
  "size { x: 368 y: 6 }\n"
  "size_mode: SIZE_MODE_MANUAL\n"
  position { z: 0 }
}
