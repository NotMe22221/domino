components { id: "co" component: "/main/domino.collisionobject" }
components { id: "script" component: "/main/domino.script" }
embedded_components {
  id: "sprite"
  type: "sprite"
  data:
  "default_animation: \"domino1\"\n"
  "material: \"/builtins/materials/sprite.material\"\n"
  "textures { sampler: \"texture_sampler\" texture: \"/assets/game.atlas\" }\n"
  position { z: 0 }
}
