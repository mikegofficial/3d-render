/* ==========================================================================
   Curated Exterior & Interior 3D Walkthrough Data (Calibrated 1 unit = 1 ft)
   Coordinate Convention:
     wx = +(y_svg - 720) / 18   (+X = East courtyard, -X = West driveway)
     wy = elevation_ft          (0.0 = 1st Floor FFE, -1.5 = ADU, +11.69 = 2nd Fl)
     wz = -(x_svg - 1350) / 18  (-Z = North street front, +Z = South rear ADU)
   ========================================================================== */
window.PROPERTY_TOUR = [
  {
    id: "north-front",
    num: "01",
    shortLabel: "North Front",
    kicker: "EXTERIOR · NORTH FACADE (A3.0-1)",
    title: "North Street Arrival",
    mode: "exterior",
    cutaway: "full",
    image: "assets/north-front.jpg",
    imageTag: "A3.0-1 · North Orthographic Study",
    camPos: [10, 16.5, -98],
    camTarget: [-3.5, 11.5, -36],
    pinPos: [5.5, 10.8, -50.5],
    dims: [
      { val: "29'-7½\"", lbl: "High Eave (+FFE)" },
      { val: "4 : 12", lbl: "Main Shed Pitch" },
      { val: "10'-0\"", lbl: "Fluted Glass (V)" }
    ],
    summary: "Sculptural asymmetrical shed massing anchored by a curved stacked-bond Iron Ore brick entry volume, recessed black Board & Batten window channel, and 2'-0\" T&G wood-soffit overhangs.",
    swatches: [
      { color: "#4d3836", name: "Iron Ore Velour Brick", note: "Vertical stacked-bond masonry on curved entry wall & 2-story vertical pier." },
      { color: "#f1ede4", name: "Warm Off-White / Ecru Stucco", note: "Smooth primary body cladding across upper shed wall and 4:12 office wing." },
      { color: "#1d1f22", name: "Matte Black Board & Batten", note: "Full-height recessed vertical channel above, between, and below stacked windows I & A." },
      { color: "#cfe0e8", name: "Q19 Doric Fluted Glass Block", note: "Twin 1'-4\" × 10'-0\" vertical strips (Type V); dimensional fluted ribs face inward." }
    ],
    details: [
      "Curved dark-charcoal Hardie eyebrow canopy (R=3'-0\" outer radius) framing the 5'×10' full-lite entry door, 2' sidelite, and 2' transom.",
      "Architectural vertical linear LED wall sconce centered on the brick field beside the entry.",
      "Crushed-granite walkway with steel edging leading cleanly to the no-step visitable entry threshold."
    ]
  },
  {
    id: "pool-courtyard",
    num: "02",
    shortLabel: "Pool Courtyard",
    kicker: "EXTERIOR · EAST COURTYARD (A1.0 / A3.0-2)",
    title: "East Pool & Breeze-Block Courtyard",
    mode: "exterior",
    cutaway: "full",
    image: "assets/pool-courtyard.jpg",
    imageTag: "A1.0 · Courtyard & Dragon-Scale Pool",
    camPos: [74, 30, -26],
    camTarget: [10, 7.5, -20],
    pinPos: [19, 3.5, -23],
    dims: [
      { val: "12' × 10'", lbl: "Arched Pool Doors" },
      { val: "10'-0\"", lbl: "1st Fl. Ceiling" },
      { val: "2'-0\"", lbl: "2nd Fl. Overhang" }
    ],
    summary: "Private east-facing courtyard enclosed by a geometric breeze-block garden wall, pairing a 'dragon-scale' emerald-tiled pool with a dark bronze metal trellis and cantilevered 2nd-story Board & Batten band.",
    swatches: [
      { color: "#1b6b63", name: "Dragon-Scale Glazed Pool Tile", note: "Scalloped ceramic waterline tile — cut top course with full uncut lower row to highlight scale relief." },
      { color: "#e5dec9", name: "Architectural Breeze Block", note: "Patterned masonry screen wall filtering east street views while preserving airflow." },
      { color: "#2b2d30", name: "2nd-Story Board & Batten Band", note: "Cantilevered dark vertical siding with curved upper eyebrow & panoramic L/K/M glazing." },
      { color: "#3b3531", name: "Dark Bronze Metal Trellis", note: "Open architectural pergola shading the triple-arched steel Living Room doors." }
    ],
    details: [
      "Curved panoramic glass dining bay (four Type D curved fixed lites) anchors the south end of the pool terrace.",
      "Screened Patio with dark architectural mesh connects the main living core to the 2-car garage and rear courtyard."
    ]
  },
  {
    id: "entry-stair",
    num: "03",
    shortLabel: "Front Entry",
    kicker: "INTERIOR · 1ST FLOOR FOYER (A5.0 / A5.2)",
    title: "Front Entry & Curved Stair",
    mode: "interior",
    cutaway: "first",
    image: "assets/entry-stair.jpg",
    imageTag: "A5.0 · Curved Stair & Fluted Walnut Arch",
    camPos: [3.2, 5.4, -47.2],
    camTarget: [2.5, 5.2, -35.5],
    pinPos: [3.5, 4.0, -43.5],
    dims: [
      { val: "10'-0\"", lbl: "Ceiling Height" },
      { val: "8'-0\"", lbl: "Twin Deep Arches" },
      { val: "33\" / 51\"", lbl: "Archway Depths" }
    ],
    summary: "Graphic diagonal black-and-white tile foyer anchored by a sculptural curved plaster stair wall, custom charcoal-stained walnut bench storage, and wide fluted walnut paneling wrapping twin deep archways.",
    swatches: [
      { color: "#2c2623", name: "Rubio Charcoal-Stained Walnut", note: "Wide fluted 3D wall panels captured by smooth walnut trim continuing up and over the 8' arch." },
      { color: "#d8d5ce", name: "Diagonal Black & White Tile", note: "Classic checkerboard stone/porcelain field transitioning cleanly at the archway thresholds." },
      { color: "#c99b68", name: "Bamboo Stair Treads & Walnut Rail", note: "Rounded lower landing step with bamboo upper treads and wall-mounted walnut standoff handrail." }
    ],
    details: [
      "Twin opposing contemporary rounded archways (33\" and 51\" deep) equipped with motion-triggered concealed LED grazing channels.",
      "Statement tiered glass chandelier centered on the 10' foyer ceiling; consolidated scene keypads beside the stair."
    ]
  },
  {
    id: "reading-nook",
    num: "04",
    shortLabel: "Reading Nook",
    kicker: "INTERIOR · NORTH-EAST CORNER (A5.1-13..15)",
    title: "Moody Reading Nook",
    mode: "interior",
    cutaway: "first",
    image: "assets/reading-nook.jpg",
    imageTag: "A5.1 · Fluted Glass Blocks & Library",
    camPos: [14.0, 5.2, -41.5],
    camTarget: [16.8, 5.0, -48.5],
    pinPos: [15.5, 4.0, -46.0],
    dims: [
      { val: "10'-0\"", lbl: "Ceiling Height" },
      { val: "2 × 10'", lbl: "Glass Block Strips" },
      { val: "Full Ht.", lbl: "Adjustable Shelves" }
    ],
    summary: "Intimate, jewel-box library tucked behind the curved brick corner, glowing with diffused daylight through twin 10-foot fluted glass-block strips alongside custom collectible shelving and a linear hearth.",
    swatches: [
      { color: "#223438", name: "Moody Botanical / Gothic Wallpaper", note: "Deep saturated charcoal-teal print enveloping walls above millwork." },
      { color: "#5c3f2b", name: "Custom Walnut Collectible Library", note: "Floor-to-ceiling adjustable shelving maximized for art books and sculptural collectibles." },
      { color: "#cfe0e8", name: "Interior-Fluted Q19 Glass Block", note: "Dimensional vertical ribs face into the room for rich daylight refraction and street privacy." }
    ],
    details: [
      "Floating custom wood window bench spanning beneath the North-East glass-block corner.",
      "Low-profile linear electric fireplace centered on the west partition wall (Elevation A5.1-13) adjacent to the moody tiled Pool/Powder Bath."
    ]
  },
  {
    id: "living-room",
    num: "05",
    shortLabel: "Living Room",
    kicker: "INTERIOR · MAIN LIVING CORE (A5.0 / A5.1-8)",
    title: "Living Room & Arched Steel Doors",
    mode: "interior",
    cutaway: "first",
    image: "assets/living-arches.jpg",
    imageTag: "A5.0 · Indoor-Outdoor Arched Glazing",
    camPos: [-4.5, 5.4, -22.5],
    camTarget: [9.5, 5.2, -23.5],
    pinPos: [2.0, 4.0, -23.0],
    dims: [
      { val: "10'-0\"", lbl: "Ceiling Height" },
      { val: "12' × 10'", lbl: "Courtyard Doors" },
      { val: "10'-0\"", lbl: "West Fixed Slot E" }
    ],
    summary: "Sunlit mid-century modern gathering space framed by symmetrical black-steel arched glazing — an interior fixed-glass partition to the foyer and 12-foot arched doors opening onto the pool terrace.",
    swatches: [
      { color: "#1f2124", name: "Slim Black Steel Arched Frames", note: "10' tall fixed curved-top entry partition echoing the 8' doors & arched transom on the east wall." },
      { color: "#734f34", name: "Variegated Vertical Wood Slats", note: "Custom non-traditional multi-width walnut slat detailing flanking full-height glazing." },
      { color: "#ede8de", name: "Warm Plaster Hearth & Pit Sofa", note: "Rounded-corner fireplace media wall paired with a deep modular pit sofa & twin Eames lounge chairs." }
    ],
    details: [
      "Threshold aligns the transition from diagonal B&W foyer tile to continuous warm wide-plank wood flooring.",
      "Built-in full-height walnut bookcase recessed beside the plaster fireplace breast (Sheet A5.1-6)."
    ]
  },
  {
    id: "kitchen",
    num: "06",
    shortLabel: "Kitchen",
    kicker: "INTERIOR · CULINARY CORE (A5.0 / A5.1-5..7)",
    title: "Kitchen & Avocatus Waterfall Island",
    mode: "interior",
    cutaway: "first",
    image: "assets/kitchen-avocatus.jpg",
    imageTag: "A5.0 · Avocatus Quartzite & Black Walnut",
    camPos: [-5.5, 5.5, -17.5],
    camTarget: [2.5, 4.2, -10.0],
    pinPos: [1.5, 4.0, -11.5],
    dims: [
      { val: "10'-4\"", lbl: "Island Length" },
      { val: "84\" Max", lbl: "Linear LED Pendant" },
      { val: "10'-0\"", lbl: "Ceiling Height" }
    ],
    summary: "Showpiece culinary workspace centered on a sculpted Avocatus quartzite waterfall island oriented to highlight the slab's sweeping 'dragon-head' veining, paired with black-stained vertical-grain walnut cabinetry.",
    swatches: [
      { color: "#234233", name: "Avocatus Quartzite Slab", note: "Deep forest-green stone with dramatic emerald-gold movement & waterfall drop across the island." },
      { color: "#24211f", name: "Black-Stained Vertical Walnut", note: "Continuous vertical-grain Rubio charcoal walnut fronts with micro-reeded tambour island back." },
      { color: "#191a1c", name: "Leathered Infiniti Black Stone", note: "Perimeter cooktop & beverage bar countertops paired with dark bronze integrated appliances." }
    ],
    details: [
      "Open walnut display shelving with matte-black interiors and concealed LED accent lighting.",
      "Adjacent Mud/Pantry suite features a 12'×2' glass-block transom (Type U) toward the screened patio, matte Fenix cabinetry, and built-in undercounter pet feeding station."
    ]
  },
  {
    id: "dining-banquette",
    num: "07",
    shortLabel: "Dining Bay",
    kicker: "INTERIOR · EAST ALCOVE (A5.0 / A5.1-4..5)",
    title: "Curved Dining Banquette",
    mode: "interior",
    cutaway: "first",
    image: "assets/dining-banquette.jpg",
    imageTag: "A5.0 · Curved Bay & Wenge Table",
    camPos: [5.5, 5.3, -13.5],
    camTarget: [13.8, 4.6, -7.5],
    pinPos: [12.5, 4.0, -8.5],
    dims: [
      { val: "4 × 2'-9\"", lbl: "Curved Bay Glass D" },
      { val: "10'-0\"", lbl: "North Pool Slot C" },
      { val: "10'-0\"", lbl: "Ceiling Height" }
    ],
    summary: "Sun-drenched circular dining bay wrapping four custom-curved 7-foot windows around a tailored Crypton performance banquette and custom contoured Wenge wood table.",
    swatches: [
      { color: "#d7cfc2", name: "Crypton Performance Upholstery", note: "Stain-resistant tailored bouclé/linen channel upholstery following the exact architectural wall arc." },
      { color: "#342621", name: "Contoured Dark Wenge Table", note: "Custom organic tabletop silhouette shaped for effortless banquette entry and island flow." },
      { color: "#b59257", name: "Sculptural Brass Chandelier", note: "Multi-arm modern sputnik pendant suspended at the geometric center of the curved bay." }
    ],
    details: [
      "Direct sightlines north across the emerald-tiled pool through a full-height 3'×10' fixed glass panel (Type C).",
      "Full-lite 10' exterior door (109) steps directly out to the covered screened patio with electric hearth."
    ]
  },
  {
    id: "office-study",
    num: "08",
    shortLabel: "Study / Office",
    kicker: "INTERIOR · NORTH-WEST WING (A2.0)",
    title: "Downstairs Study & Office",
    mode: "interior",
    cutaway: "first",
    image: "assets/office-study.jpg",
    imageTag: "A2.0 · Arched Pocket Door & Floating Desk",
    camPos: [-8.5, 5.2, -37.5],
    camTarget: [-14.5, 4.8, -43.5],
    pinPos: [-12.5, 4.0, -41.0],
    dims: [
      { val: "9'-0\"", lbl: "Ceiling Height" },
      { val: "8'-0\"", lbl: "Arched Pocket Door" },
      { val: "59\" Wide", lbl: "Live-Edge Shelves" }
    ],
    summary: "Quiet, moody north-west study entered through an 8-foot arched pocket door, featuring a wall-hung stone-topped desk, ventilated under-desk drive cabinetry, and twin 59\" live-edge walnut shelves.",
    swatches: [
      { color: "#3a3d37", name: "Moody Textured Wallcovering", note: "Deep olive-charcoal saturated wall finish creating an intimate acoustic retreat." },
      { color: "#303234", name: "Basalt Concrete / Midnight Melange", note: "Durable dark architectural surface over concealed wall-blocked floating desk framing." },
      { color: "#68472f", name: "59\" Live-Edge Walnut Shelving", note: "Organic solid walnut upper shelves paired with full-height hallway cabinetry outside." }
    ],
    details: [
      "Balanced north & west daylight from two 1'-6\"×5'-0\" fixed slot windows (Type A) and a 3'×5' operable casement (Type G).",
      "Paired with moody jewel-toned Bath 1 just down the private west vestibule."
    ]
  },
  {
    id: "game-room",
    num: "09",
    shortLabel: "Game Room",
    kicker: "INTERIOR · 2ND FLOOR NORTH (A4.0 / A5.2)",
    title: "Upstairs Game Room & Poster Gallery",
    mode: "interior",
    cutaway: "second",
    image: "assets/game-room.jpg",
    imageTag: "2nd Fl · Tambour Wainscot & LED Cove",
    camPos: [-1.5, 17.2, -34.0],
    camTarget: [1.5, 16.8, -44.5],
    pinPos: [0.5, 15.5, -40.0],
    dims: [
      { val: "9' – 12'", lbl: "Vaulted 4:12 Clg" },
      { val: "4 × 6'-0\"", lbl: "Vertical Slots I" },
      { val: "24\" × 48\"", lbl: "Terrazzo Bath Tile" }
    ],
    summary: "Elevated media & game lounge approached along a sunlit concert-poster gallery hall, wrapped in micro-reeded tambour wainscoting with a concealed LED uplight ledge washing gothic-print wallpaper.",
    swatches: [
      { color: "#232528", name: "Micro-Reeded Tambour Wainscot", note: "¾\" double-bead vertical tambour with flush baseboard echoing the kitchen island detailing." },
      { color: "#2a272c", name: "Gothic / Botanical Print Wallpaper", note: "Dramatic dark patterned upper walls grazed by a continuous LED channel picture ledge." },
      { color: "#1d1e20", name: "Bijoux Black Terrazzo (Bath 2)", note: "Large-format 24\"×48\" dark terrazzo slabs paired with a glass-brick walk-in shower enclosure." }
    ],
    details: [
      "Second-floor gallery corridor features custom display racks for framed music posters beneath low-heat architectural track heads and a 10' panoramic clerestory (Type L).",
      "Perimeter ceiling LED cove lighting and wall blocking for mounted multi-monitor gaming/media setup."
    ]
  },
  {
    id: "primary-adu",
    num: "10",
    shortLabel: "Primary & ADU",
    kicker: "INTERIOR · 2ND FL SOUTH & REAR ADU (A5.2)",
    title: "Primary Bath Sanctuary & Rear ADU",
    mode: "interior",
    cutaway: "second",
    image: "assets/primary-bath.jpg",
    imageTag: "A5.2 · Clawfoot Alcove & Dual LED Vanity",
    camPos: [-3.5, 17.2, -8.0],
    camTarget: [-6.0, 16.5, -16.5],
    pinPos: [-4.5, 15.5, -13.0],
    dims: [
      { val: "9' × 6'", lbl: "Primary Slider N" },
      { val: "607 SF", lbl: "Detached Rear ADU" },
      { val: "-1'-6\"", lbl: "ADU Floor Datum" }
    ],
    summary: "South-wing Primary Suite pairing a vaulted bedroom with a spa bath featuring a clawfoot soaking tub under an arched mosaic niche, plus a self-contained 607 SF detached ADU across the rear carport.",
    swatches: [
      { color: "#1b1c1e", name: "Infiniti Black & B&W Marble", note: "Floating walnut double vanity with toe-kick LED glow, recessed backlit mirror cabinets, and B&W stone floor." },
      { color: "#d9d4ca", name: "Arched Tile Inlay & Tub Ledges", note: "Clawfoot-style tub framed by quartzite-topped shelf walls beneath a tall arched mosaic inset." },
      { color: "#5f5c58", name: "ADU Two-Tone Fenix & Aged Bronze", note: "Rear 1-bedroom ADU (assets/adu-suite.jpg) with matte Fenix kitchenette, rounded drywall corners, 10' glass blocks, and aged bronze bath." }
    ],
    details: [
      " Overhead flat roof skylight (Type T) and 10'+ wide West clerestory openings bathe the primary bath & closet in natural zenithal light.",
      "Detached ADU at the south rear (-1'-6\" datum) includes full stainless kitchenette, stacked laundry closet, accessible grab-bar shower, and private courtyard entry."
    ]
  }
];
