/* ==========================================================================
   Curated 12-Stop Exterior & Interior 3D Walkthrough Data (v2 — CD Set + Slides)
   Coordinate Convention (1 unit = 1 ft):
     +X = East (Pool Courtyard)    -X = West (Driveway / Carport)
     +Y = Elevation above 1st Fl   (0.0 = 1st Fl, -1.5 = ADU, +11.69 = 2nd Fl)
     -Z = North (Street Front)     +Z = South (Rear ADU)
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
    summary: "Sculptural asymmetrical shed massing anchored by a curved stacked-bond Iron Ore brick entry volume, recessed matte-black Board & Batten window channel (I & A), and 2'-0\" T&G wood-soffit overhangs.",
    swatches: [
      { color: "#4d3836", name: "Iron Ore Velour Brick", note: "Vertical stacked-bond masonry on curved entry wall & 2-story vertical pier." },
      { color: "#f3efe6", name: "Warm Off-White / Ecru Stucco", note: "Smooth primary body cladding across upper shed wall and 4:12 office wing." },
      { color: "#1f2226", name: "Matte Black Board & Batten", note: "Full-height recessed North channel above, between, and below stacked windows I & A." },
      { color: "#cfe0e8", name: "Q19 Doric Fluted Glass Block", note: "Twin 1'-4\" × 10'-0\" vertical strips (Type V); dimensional fluted ribs face inward." }
    ],
    details: [
      "Curved dark-charcoal Hardie eyebrow canopy framing the 5'×10' full-lite entry door, 2' sidelite, and 2' transom.",
      "Architectural vertical linear LED wall sconce centered on the brick field beside the entry.",
      "Crushed-granite walkway with steel edging leading cleanly to the no-step visitable entry threshold."
    ]
  },
  {
    id: "pool-courtyard",
    num: "02",
    shortLabel: "Pool & Courtyard",
    kicker: "EXTERIOR · EAST COURTYARD & POOL (A1.0 / A3.0-2)",
    title: "East Pool & Breeze-Block Courtyard",
    mode: "exterior",
    cutaway: "full",
    image: "assets/pool-courtyard.jpg",
    imageTag: "A1.0 · Raised D-Pool & Ecru 2nd Story",
    camPos: [72, 23, -8],
    camTarget: [8, 9.5, -22],
    pinPos: [22.5, 2.2, -25.4],
    dims: [
      { val: "15' × 11'", lbl: "Raised D-Shape Pool" },
      { val: "6'-0\" Band", lbl: "Ecru Board & Batten" },
      { val: "12' × 10'", lbl: "Arched Pool Doors" }
    ],
    summary: "Raised D-shaped plunge pool centered directly outside the 12-foot arched Living Room doors under a curved-post black metal pergola, framed by warm off-white/ecru upstairs cladding and geometric triangular pavers.",
    swatches: [
      { color: "#18857c", name: "Dragon-Scale Glazed Pool Tile", note: "Scalloped ceramic waterline tile — cut top row with uncut lower course to highlight scale relief." },
      { color: "#eee9df", name: "Off-White Stucco & 6' B&B Band", note: "Upstairs East & South walls are warm off-white/ecru stucco above & below a 6'-0\" vertical Board & Batten belly band wrapping the curved SE corner." },
      { color: "#dfd9cc", name: "Posa Architectural Breeze Block", note: "Open rectangular masonry garden wall separating the south driveway & equipment pad from the pool terrace." },
      { color: "#2b2e33", name: "Triangular Stepping Pavers & Pergola", note: "Large geometric dark stone pavers in black river gravel + curved-post metal trellis over side porch." }
    ],
    details: [
      "Semi-circular West end of the raised-coping pool aligns on axis with the triple-arched Living Room doors.",
      "Smooth continuous curved glass Dining Bay (Type D curved lites) overlooks the south-west corner of the pool."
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
    camTarget: [3.0, 5.0, -35.5],
    pinPos: [3.5, 4.0, -43.5],
    dims: [
      { val: "10'-0\"", lbl: "Ceiling Height" },
      { val: "8'-0\"", lbl: "Twin Deep Arches" },
      { val: "33\" / 51\"", lbl: "Archway Depths" }
    ],
    summary: "Graphic diagonal black-and-white tile foyer anchored by a sculptural curved plaster stair wall, custom charcoal-stained walnut shoe-storage bench, and wide fluted walnut paneling wrapping twin deep archways.",
    swatches: [
      { color: "#2c231f", name: "Rubio Charcoal-Stained Walnut", note: "Wide fluted 3D wall panels captured by smooth walnut trim continuing up and over the 8' arch." },
      { color: "#ede9e0", name: "Diagonal Black & White Tile", note: "Checkerboard floor field transitioning cleanly to wide-plank wood at the archway thresholds." },
      { color: "#9d7149", name: "Bamboo Treads & Walnut Rail", note: "Rounded lower landing step with bamboo upper treads and wall-mounted walnut standoff handrail." }
    ],
    details: [
      "Twin opposing contemporary rounded archways (33\" and 51\" deep) with motion-activated concealed LED grazing.",
      "Tiered glass chandelier on the 10' ceiling; consolidated scene keypad bank relocated beside the stair."
    ]
  },
  {
    id: "reading-nook",
    num: "04",
    shortLabel: "Reading & Pool Bath",
    kicker: "INTERIOR · NE CORNER & POWDER (A5.1-9..15)",
    title: "Reading Nook ('Neutral Goth')",
    altTitle: "Tiled Pool / Powder Bath",
    altSubLabel: "Pool Bath (Powder)",
    mainSubLabel: "Reading Nook",
    altImage: "assets/pool-bath.jpg",
    altImageTag: "A5.1 · Marigold Metallic Tile & Glass Block",
    altCamPos: [13.2, 5.0, -35.8],
    altCamTarget: [16.8, 4.8, -39.2],
    mode: "interior",
    cutaway: "first",
    image: "assets/reading-nook.jpg",
    imageTag: "A5.1 · Damask Wallpaper, Collectibles & Fluted Glass",
    camPos: [11.8, 5.2, -42.2],
    camTarget: [15.5, 4.8, -48.5],
    pinPos: [14.5, 4.0, -45.5],
    dims: [
      { val: "10'-0\"", lbl: "Ceiling Height" },
      { val: "3 × 10'", lbl: "V Glass Blocks (Nook+Bath)" },
      { val: "TV-Size", lbl: "Linear Elec. Hearth" }
    ],
    summary: "Moody 'Neutral Goth' collector's parlor wrapped in dark charcoal damask wallpaper with floor-to-ceiling curiosities & framed-art shelving, curved window bench under twin 10' fluted glass blocks, burnt-amber velvet swivel chair, and violet-amber linear hearth — paired with a fully tiled Marigold Metallic Pool Bath next door.",
    swatches: [
      { color: "#232629", name: "Dark Charcoal Damask Wallpaper", note: "Tonal matte black-on-charcoal botanical damask enveloping walls around full-height dark shelving." },
      { color: "#a44d22", name: "Burnt-Amber Velvet Swivel Chair", note: "Sculptural rust-amber velvet lounge chair paired with clustered Moroccan perforated pendant lanterns." },
      { color: "#7c5b38", name: "Pool Bath: Marigold Metallic Tile", note: "Adjacent Powder/Pool Bath is 100% tiled in Ann Sacks bronze honeycomb + floral feature mural, Basalt Concrete floating vanity & black smart toilet." }
    ],
    details: [
      "Curved floating wood window bench hugs the NE corner beneath two 10' interior-fluted Q19 glass-block strips.",
      "Flush wall-mounted TV-sized linear electric fireplace on the west partition (Elevation A5.1-13); toggle above to inspect the adjacent Pool Bath."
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
    camTarget: [12.0, 4.8, -25.0],
    pinPos: [2.0, 4.0, -24.5],
    dims: [
      { val: "10'-0\"", lbl: "Ceiling Height" },
      { val: "12' × 10'", lbl: "Arched Pool Doors" },
      { val: "10'-0\"", lbl: "West Fixed Slot E" }
    ],
    summary: "Mid-century modern bring-the-outside-in gathering core framed by twin 10-foot black-steel arched glass walls — looking directly out into the raised turquoise D-shaped plunge pool.",
    swatches: [
      { color: "#23262b", name: "Slim Black Steel Arched Glazing", note: "Fixed curved-top foyer glass partition echoing the 12'-wide triple-arched courtyard doors." },
      { color: "#69462d", name: "Variegated Vertical Walnut Slats", note: "Non-traditional multi-width walnut slat detailing & full-height recessed fireplace library." },
      { color: "#dad3c6", name: "Pit Sofa & Twin Eames Loungers", note: "Deep modular pit sofa paired with two carryover Eames-style leather chairs & ottomans." }
    ],
    details: [
      "Direct axial view from the fireplace hearth through the triple-arched steel doors onto the raised D-shaped pool.",
      "Custom window casing detail captures 3D kitchen tile on one side and warm wood paneling on the Living Room side."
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
    camPos: [-5.2, 5.5, -18.0],
    camTarget: [1.5, 4.0, -10.5],
    pinPos: [-1.0, 4.0, -11.5],
    dims: [
      { val: "10'-4\"", lbl: "Avocatus Island" },
      { val: "84\" Wide", lbl: "Walnut LED Bar" },
      { val: "¾\" Bead", lbl: "Tambour Island Base" }
    ],
    summary: "Showpiece kitchen centered on a single-level 10'-4\" Avocatus quartzite waterfall island templated to showcase the slab's sweeping 'dragon-head' veining, paired with black-stained vertical-grain walnut cabinetry.",
    swatches: [
      { color: "#234433", name: "Avocatus Leathered Quartzite", note: "Deep forest-green stone with dramatic emerald-gold movement & smooth waterfall drop." },
      { color: "#2c231f", name: "Black-Stained Vertical Walnut", note: "Continuous vertical-grain Rubio charcoal walnut fronts + micro-reeded tambour island back flush with toe-kick." },
      { color: "#17191c", name: "Infiniti Black / Black Diamond", note: "Perimeter cooktop & beverage bar tops paired with Dark Bronze appliances & open walnut shelves." }
    ],
    details: [
      "Up to 84\" stained-walnut linear LED bar pendant suspended over the island.",
      "Adjacent Mud/Pantry features a 12'×2' glass-block transom (Type U) to the screened porch, Fenix cabinets, and recessed undercounter dog-bowl station."
    ]
  },
  {
    id: "dining-banquette",
    num: "07",
    shortLabel: "Dining Bay",
    kicker: "INTERIOR · CURVED ALCOVE (A5.0 / A5.1-4..5)",
    title: "Curved Dining Banquette",
    mode: "interior",
    cutaway: "first",
    image: "assets/dining-banquette.jpg",
    imageTag: "A5.0 · Dark-Teal Crypton & 3x Faceted Pendants",
    camPos: [5.5, 5.3, -13.5],
    camTarget: [14.0, 4.6, -8.0],
    pinPos: [13.0, 4.0, -8.5],
    dims: [
      { val: "4 × 2'-9\"", lbl: "Curved Bay Glass D" },
      { val: "× 3", lbl: "Faceted Pendants" },
      { val: "10'-0\"", lbl: "Ceiling Height" }
    ],
    summary: "Continuous curved panoramic glass bay wrapping a custom dark charcoal-teal Crypton velvet banquette and contoured Wenge wood dining table beneath three faceted black-and-walnut pendants.",
    swatches: [
      { color: "#213136", name: "Dark Charcoal-Teal Crypton", note: "Easy-clean performance velvet/chenille upholstery tailored to the exact architectural curve." },
      { color: "#2c231f", name: "Contoured Dark Wenge Table", note: "Custom organic pedestal tabletop shaped for effortless seating flow beside the island." },
      { color: "#23262b", name: "3× Faceted Geometric Pendants", note: "Cluster of three matte-black & warm-walnut polyhedral pendants suspended over the table." }
    ],
    details: [
      "Unobstructed view north across the turquoise Dragon-Scale plunge pool through Type C & curved Type D glass.",
      "Steps directly out through full-lite door 109 onto the covered Screened Patio."
    ]
  },
  {
    id: "office-study",
    num: "08",
    shortLabel: "Study / Office",
    kicker: "INTERIOR · 1ST FL NW STUDY (A2.0)",
    title: "Downstairs Study & Office",
    mode: "interior",
    cutaway: "first",
    image: "assets/office-study.jpg",
    imageTag: "A2.0 · Arched Door, Corner Desk & Live-Edge Shelves",
    camPos: [-13.5, 5.2, -43.2],
    camTarget: [-10.0, 4.6, -37.5],
    pinPos: [-12.5, 4.0, -39.5],
    dims: [
      { val: "9'-0\"", lbl: "Flat Ceiling" },
      { val: "8'-0\"", lbl: "Arched Door 101" },
      { val: "2 × 59\"", lbl: "Live-Edge Shelves" }
    ],
    summary: "Moody matte charcoal-graphite study entered through an 8-foot rounded-arch walnut door, featuring a wall-blocked curved-corner Basalt Concrete desk with dual monitors, under-desk hard-drive cabinetry, and twin 59\" live-edge shelves.",
    swatches: [
      { color: "#2a2d30", name: "Moody Charcoal-Graphite Walls", note: "Rich dark envelope with clean 9'-0\" flat ceiling and warm wide-plank oak flooring." },
      { color: "#2d2f33", name: "Basalt Concrete / Midnight Melange", note: "Curved-corner floating worktop with ventilated under-desk built-in housing drives & power." },
      { color: "#69462d", name: "59\" Live-Edge Wood Shelves", note: "Reused natural live-edge floating shelves on minimal black brackets + cognac leather chair." }
    ],
    details: [
      "Across from the desk sits a tailored lounge sofa flanked by end tables beneath West casement window G (3'×5') and North vertical slot window A (1'-6\"×5').",
      "Connects directly via door 102 to the moody 1st-Floor Office Bath (Stop 09)."
    ]
  },
  {
    id: "office-bath",
    num: "09",
    shortLabel: "Office Bath",
    kicker: "INTERIOR · 1ST FLOOR BATH 1 (A5.1-16..18)",
    title: "1st Floor Office Bath (Bath 1)",
    mode: "interior",
    cutaway: "first",
    image: "assets/office-bath.jpg",
    imageTag: "A5.1 · 3D Black Chevron Tile & Emerald Shower Floor",
    camPos: [-11.5, 5.0, -26.8],
    camTarget: [-16.2, 4.6, -30.5],
    pinPos: [-14.0, 4.0, -29.5],
    dims: [
      { val: "9'-0\"", lbl: "Ceiling Height" },
      { val: "5' × 3'", lbl: "Shower Clerestory F" },
      { val: "32\" Drain", lbl: "Matte Black Linear" }
    ],
    summary: "Moody & rich jewel-box bath pairing dramatic black 3D geometric chevron stone shower walls and emerald-green herringbone floor mosaic with Champagne Bronze fixtures, matte-black smart toilet, and an octagonal gold bamboo mirror.",
    swatches: [
      { color: "#1f2226", name: "3D Chevron & Smooth Dark Slate", note: "Dimensional fluted/chevron black stone side walls paired with smooth coordinating panels on the shower plumbing wall." },
      { color: "#2d5e4a", name: "Emerald Herringbone Shower Floor", note: "Rich green mosaic shower pan with black marble curb and matte-black linear trench drain." },
      { color: "#c9a769", name: "Champagne Bronze & Avocatus Top", note: "Delta Trinsic Champagne Bronze shower/wall faucet, Kohler black sink, Avocatus remnant vanity top & octagonal bamboo mirror." }
    ],
    details: [
      "High 5'×3' West clerestory window (Type F) washes natural daylight down the dimensional 3D black tile relief.",
      "Includes Anzzi matte-black auto-flush smart bidet toilet and double-door hallway closet (103)."
    ]
  },
  {
    id: "game-room",
    num: "10",
    shortLabel: "Game Room & Bath 2",
    kicker: "INTERIOR · 2ND FL NORTH & BATH 2 (A4.0 / A5.2)",
    title: "Upstairs Game Room & Poster Hall",
    altTitle: "Game Room Bath (Bath 2)",
    altSubLabel: "Game Bath (Bath 2)",
    mainSubLabel: "Game Room",
    altImage: "assets/game-bath.jpg",
    altImageTag: "A5.2 · Bijoux Black Terrazzo & Glass-Brick Shower",
    altCamPos: [-4.2, 16.8, -28.8],
    altCamTarget: [-8.5, 16.2, -24.5],
    mode: "interior",
    cutaway: "second",
    image: "assets/game-room.jpg",
    imageTag: "2nd Fl · Flat 9' LED Cove, 3D Wave Wall & Dual Desk",
    camPos: [-0.5, 16.9, -34.2],
    camTarget: [3.2, 16.0, -43.5],
    pinPos: [1.5, 15.5, -40.0],
    dims: [
      { val: "9'-0\" Flat", lbl: "LED Cove Ceiling" },
      { val: "2 Stations", lbl: "Mounted Monitor Desk" },
      { val: "24\" × 48\"", lbl: "Bijoux Terrazzo" }
    ],
    summary: "Contemporary 9-foot flat-ceiling media & gaming lounge wrapped in matte-black micro-reeded tambour wainscoting with a concealed LED uplight ledge grazing dark 3D wavy sculpted walls, dual-station Basalt Concrete monitor desk, and adjacent Glass-Brick & Terrazzo Bath 2.",
    swatches: [
      { color: "#1f2226", name: "Tambour Wainscot & 3D Wave Wall", note: "Flush-baseboard black micro-tambour wainscot + upward-shining LED channel ledge illuminating 3D wavy charcoal wall texture." },
      { color: "#2d2f33", name: "Dual-Monitor Basalt Concrete Desk", note: "Wall-blocked dual gaming/workstation desk along the stair wall + perimeter ceiling LED cove." },
      { color: "#151619", name: "Bath 2: Bijoux Black Terrazzo", note: "Toggle above to view Bath 2: 24\"×48\" speckled black terrazzo floor, plum-black vertical tile, Glass-Brick walk-in shower & wavy black marble LED mirror." }
    ],
    details: [
      "Approached via the sunlit 2nd-floor concert/music poster gallery corridor with low-heat black track heads and 10' panoramic window L.",
      "Single narrow 1'-6\"×6' North slot window (I) and 3'×6' West casement (S) preserve glare-free screen viewing."
    ]
  },
  {
    id: "primary-bath",
    num: "11",
    shortLabel: "Master / Primary Bath",
    kicker: "INTERIOR · 2ND FL BATH 3 (A5.2-12..15)",
    title: "Master / Primary Bath Sanctuary",
    mode: "interior",
    cutaway: "second",
    image: "assets/primary-bath.jpg",
    imageTag: "A5.2 · 72\" Black Clawfoot Tub, B&W Mosaic & Skylight",
    camPos: [2.8, 16.9, -11.5],
    camTarget: [-3.5, 16.0, -16.8],
    pinPos: [-2.0, 15.5, -14.5],
    dims: [
      { val: "72\" Black", lbl: "Lena Clawfoot Tub" },
      { val: "×2 Heads", lbl: "Arched Double Shower" },
      { val: "Skylight T", lbl: "Overhead Daylight" }
    ],
    summary: "Skylit spa sanctuary featuring a 72\" matte-black cast-iron double-slipper clawfoot tub flanked by quartzite-topped shelf walls beneath an arched B&W star-and-cross mosaic inset, matching B&W mosaic floor rug, arched double walk-in shower, and backlit walnut/Infiniti-Black double vanity.",
    swatches: [
      { color: "#17191c", name: "72\" Matte-Black Clawfoot & Filler", note: "Signature Hardware Lena black cast-iron tub (black claw feet, white interior) + matte-black floor filler & Infiniti Black shelf ledges." },
      { color: "#ede9e0", name: "B&W Star-and-Cross Mosaic Inlays", note: "Graphic black-and-white mosaic tile featured in the arched over-tub niche, central floor rug, and arched double shower focal wall." },
      { color: "#69462d", name: "Walnut & Infiniti Black Dual Vanity", note: "Floating walnut double vanity + secondary makeup vanity, two black Ladena sinks, matte-black Brizo wall faucets, recessed backlit mirror cabinets & LED toe-kick." }
    ],
    details: [
      "Overhead roof skylight (Type T) floods the arched glass double shower (twin matte-black rain heads + built-in bench under 7'-2\" window P) with natural zenithal light.",
      "Includes dual matte-black hardwired towel warmers and connects directly to the vaulted Primary Bedroom & Primary Closet."
    ]
  },
  {
    id: "rear-adu",
    num: "12",
    shortLabel: "Rear ADU",
    kicker: "EXTERIOR & INTERIOR · DETACHED ADU (A2.0 / A5.2)",
    title: "Detached Rear ADU Suite (607 SF)",
    mode: "exterior",
    cutaway: "full",
    image: "assets/adu-suite.jpg",
    imageTag: "A5.2 · Two-Tone Fenix Kitchenette & Fluted Glass",
    camPos: [32, 9.5, 58],
    camTarget: [-2, 4.0, 56],
    pinPos: [6, 4.0, 56],
    dims: [
      { val: "607 SF", lbl: "1-Bed Detached ADU" },
      { val: "10'-0\"", lbl: "Ceiling Height" },
      { val: "-1'-6\"", lbl: "ADU Floor Datum" }
    ],
    summary: "Self-contained 1-bedroom residence across the breezeway carport featuring an Iron Ore stacked-bond brick & fluted glass-block east facade, softly rounded drywall corners, two-tone matte Fenix kitchenette, and accessible aged-bronze spa bath.",
    swatches: [
      { color: "#5f5c58", name: "Two-Tone Matte Fenix Cabinetry", note: "Full stainless appliance suite (24\" range, micro, 18\" DW, 30\" ref) with leathered Black Diamond stone top." },
      { color: "#8c6d46", name: "Aged Bronze Accessible Bath", note: "Walk-in shower with 36\" & 12\" grab bars, handheld slide bar, shower niche, and 24\"×24\" leather-textured wall tiles." },
      { color: "#4d3836", name: "Iron Ore Brick & Twin V Glass Blocks", note: "Two full-height 10' fluted glass-block strips illuminate the living area while preserving courtyard privacy." }
    ],
    details: [
      "Rounded plaster drywall corners throughout and lever hardware on all interior doors.",
      "Private entry door (300) with integrated between-glass mini-blinds and 2' transom."
    ]
  }
];
