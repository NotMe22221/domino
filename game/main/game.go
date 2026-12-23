components { id: "script" component: "/main/game.script" }
components { id: "gui" component: "/main/game.gui" }
embedded_components {
  id: "dominos"
  type: "factory"
  data:
  "prototype: \"/main/domino.go\"\n"
  position { z: 0 }
}
embedded_components {
  id: "lasts"
  type: "factory"
  data:
  "prototype: \"/main/last.go\"\n"
  position { z: 0 }
}
embedded_components {
  id: "shelfs"
  type: "factory"
  data:
  "prototype: \"/main/shelf.go\"\n"
  position { z: 0 }
}
embedded_components {
  id: "hands"
  type: "factory"
  data:
  "prototype: \"/main/hand.go\"\n"
  position { z: 0 }
}
components { id: "clack" component: "/assets/clack.sound" }
components { id: "thud" component: "/assets/thud.sound" }
components { id: "tap" component: "/assets/tap.sound" }
components { id: "win" component: "/assets/win.sound" }
