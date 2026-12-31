import type { LocalizedText } from "../exam-quiz/types.ts"

/**
 * Anatomy Pictures: the body parts the Kelly Pang exam asks about, each shown on a diagram.
 *
 * The diagrams come from Milady Standard Nail Technology 8th Edition with the printed names
 * removed. The .svg files are our own drawings: Milady has no top view of the nail, and its
 * figure does not show the pronators or the supinator in the right place.
 * Coordinates below are in each picture's own units, not screen pixels.
 *
 * Known mistakes in the printed book, corrected here:
 * - Figure 2–7 swaps the radius and ulna labels. The radius is on the thumb side.
 * - Figure 2–10 says "Metatarsal Phalanges" for the metatarsals.
 * - Figure 3–1 calls the sweat gland a "Sebaceous (sweat) gland".
 * - Figure 2–14 points "Pronator" and "Supinator" at the wrong parts of the arm, so those two
 *   show the movement instead.
 * - Figure 3–1 draws the reticular layer as a thin strip, but the book's own text says the
 *   papillary layer is only 10 to 20 percent of the dermis. The highlight follows the text.
 */

export const ANATOMY_TITLE: LocalizedText = { en: "Anatomy Pictures", zh: "解剖图" }
export const ANATOMY_HREF = "/nail-exam-practice/anatomy-pictures"

export type AnatomySetId = "nail" | "skin" | "bones" | "muscles"

export const ANATOMY_SETS: readonly { id: AnatomySetId; title: LocalizedText }[] = [
  { id: "nail", title: { en: "Nail", zh: "指甲" } },
  { id: "skin", title: { en: "Skin", zh: "皮肤" } },
  { id: "bones", title: { en: "Bones", zh: "骨骼" } },
  { id: "muscles", title: { en: "Muscles", zh: "肌肉" } },
]

/** x, y, width, height */
export type Box = readonly [number, number, number, number]
export type Point = readonly [number, number]

export type AnatomyFigure = {
  id: string
  /** Under public/. */
  src: string
  /** Where the image file sits in the coordinate space. */
  image: Box
  /** The part of it to show. */
  view: Box
  alt: string
  /** Shown under the picture when the angle is easy to misread. */
  note?: LocalizedText
  /** Extra dots in "Find it", so the answer is not one of only one or two. */
  decoys?: readonly Point[]
}

const IMAGE = {
  nail: { src: "/nail-anatomy/nail.webp", image: [440, 290, 1150, 710] },
  nailTop: { src: "/nail-anatomy/nail-top.svg", image: [0, 0, 800, 900] },
  skin: { src: "/nail-anatomy/skin.webp", image: [20, 265, 1310, 1660] },
  arm: { src: "/nail-anatomy/arm.webp", image: [300, 20, 810, 1970] },
  hand: { src: "/nail-anatomy/hand.webp", image: [30, 20, 1070, 1640] },
  leg: { src: "/nail-anatomy/leg.webp", image: [20, 0, 600, 2830] },
  foot: { src: "/nail-anatomy/foot.webp", image: [440, 150, 650, 1640] },
  armFront: { src: "/nail-anatomy/armfront.webp", image: [40, 20, 870, 1690] },
  armBack: { src: "/nail-anatomy/armback.webp", image: [230, 20, 840, 1690] },
  lowerLeg: { src: "/nail-anatomy/lowerleg.webp", image: [250, 30, 490, 1680] },
  spread: { src: "/nail-anatomy/spread.webp", image: [130, 20, 800, 670] },
  palmDown: { src: "/nail-anatomy/palm-down.svg", image: [0, 0, 800, 900] },
  palmUp: { src: "/nail-anatomy/palm-up.svg", image: [0, 0, 800, 900] },
  together: { src: "/nail-anatomy/together.webp", image: [30, 40, 1110, 930] },
} as const satisfies Record<string, { src: string; image: Box }>

const SOLE_NOTE: LocalizedText = { en: "Seen from the bottom of the foot.", zh: "从脚底看。" }

export const ANATOMY_FIGURES = {
  "nail-side": { id: "nail-side", ...IMAGE.nail, view: [440, 290, 1150, 710], alt: "A fingertip cut in half, seen from the side" },
  "nail-top": { id: "nail-top", ...IMAGE.nailTop, view: [100, 20, 600, 800], alt: "A fingernail seen from above" },
  skin: { id: "skin", ...IMAGE.skin, view: [30, 270, 1285, 1650], alt: "A block of skin cut open to show its layers" },
  arm: {
    id: "arm",
    ...IMAGE.arm,
    view: [300, 20, 810, 1970],
    alt: "The bones of the shoulder, arm, and hand",
    decoys: [[870, 300], [900, 65], [620, 1160], [545, 1530]],
  },
  forearm: { id: "forearm", ...IMAGE.arm, view: [300, 900, 500, 1090], alt: "The bones of the forearm and hand, thumb on the left" },
  hand: { id: "hand", ...IMAGE.hand, view: [30, 20, 1070, 1640], alt: "The bones of the hand" },
  thigh: { id: "thigh", ...IMAGE.leg, view: [20, 0, 600, 1420], alt: "The bones of the upper leg and knee", decoys: [[395, 330], [395, 1310]] },
  leg: { id: "leg", ...IMAGE.leg, view: [20, 850, 600, 1250], alt: "The bones of the knee and lower leg" },
  foot: { id: "foot", ...IMAGE.foot, view: [440, 150, 650, 1640], alt: "The bones of the foot seen from below, toes at the top", note: SOLE_NOTE },
  ankle: {
    id: "ankle",
    ...IMAGE.foot,
    view: [600, 930, 490, 850],
    alt: "The bones at the back of the foot seen from below, heel at the bottom",
    note: SOLE_NOTE,
    decoys: [[760, 1130], [975, 1180], [975, 1030]],
  },
  "arm-front": { id: "arm-front", ...IMAGE.armFront, view: [150, 640, 580, 740], alt: "Muscles on the front of the forearm, palm side" },
  "arm-back": { id: "arm-back", ...IMAGE.armBack, view: [400, 640, 560, 740], alt: "Muscles on the back of the forearm" },
  "lower-leg": {
    id: "lower-leg",
    ...IMAGE.lowerLeg,
    view: [290, 130, 450, 1180],
    alt: "Muscles of the lower leg, seen from the front",
    note: { en: "Seen from the front.", zh: "从正面看。" },
    decoys: [[385, 540], [617, 930]],
  },
  "palm-down": { id: "palm-down", ...IMAGE.palmDown, view: [80, 90, 640, 790], alt: "An arm turning until the back of the hand faces up" },
  "palm-up": { id: "palm-up", ...IMAGE.palmUp, view: [80, 90, 640, 790], alt: "An arm turning until the palm faces up" },
  "fingers-apart": { id: "fingers-apart", ...IMAGE.spread, view: [130, 20, 800, 600], alt: "A hand with the fingers spread apart" },
  "fingers-together": { id: "fingers-together", ...IMAGE.together, view: [30, 40, 1110, 930], alt: "A hand with the fingers held together" },
} as const satisfies Record<string, AnatomyFigure>

export type AnatomyFigureId = keyof typeof ANATOMY_FIGURES

/** One part marked on one picture. */
export type AnatomySpot = {
  figure: AnatomyFigureId
  /** SVG path of the part. Left out when the whole picture shows it (hand movements). */
  d?: string
  /** Line width when `d` is a line along the part. Left out when `d` is a closed shape. */
  width?: number
  /** Where the dot goes in "Find it". Left out when a dot would be unclear. */
  dot?: Point
  /** Shown under the picture, so it must not name the part. */
  note?: LocalizedText
}

export type AnatomyTerm = {
  id: string
  set: AnatomySetId
  name: LocalizedText
  /** Another name the exam may use. */
  also?: LocalizedText
  sayIt: string
  /** What it is, in one short line. */
  meaning: LocalizedText
  /** Muscles only: shown with the question, since the exam asks what the muscle does. */
  clue?: LocalizedText
  /** Larger parts this one belongs to. A tap here is also a tap on them, so "Find it" hides this dot for them. */
  within?: readonly string[]
  /** The names learners confuse with this one. Wrong answers come from here. */
  mixUps: readonly string[]
  spots: readonly AnatomySpot[]
}

const TOP_PLATE = "M238 590 L238 170 C250 80 325 52 400 52 C475 52 550 80 562 170 L562 590 C555 640 530 662 505 668 C470 679 435 681 400 681 C365 681 330 679 295 668 C270 662 245 640 238 590Z"
// The whole bone, from the ball at the hip to the knee. It stops at the edge of the kneecap.
const FEMUR =
  "M104 462 L99 418 L117 386 L126 356 L148 342 L164 350 L172 366 L215 357 L236 335 L248 303 L274 284 L302 286 L326 312 L337 350 L325 380 L292 400 L272 414 L260 432 L256 452 L268 478 L262 496 L250 512 L249 560 L256 600 L264 650 L303 875 L342 1100 L358 1150 L388 1188 L440 1200 L441 1243 L390 1241 L352 1256 L332 1282 L323 1312 L322 1350 L280 1338 L249 1322 L234 1287 L245 1258 L268 1230 L265 1150 L258 1100 L210 800 L186 650 L178 600 L160 510 L134 474Z"

export const ANATOMY_TERMS: readonly AnatomyTerm[] = [
  // --- Nail ---
  {
    id: "nail-plate",
    set: "nail",
    name: { en: "nail plate", zh: "甲板" },
    sayIt: "NAYL playt",
    meaning: { en: "The hard nail you see and polish. Made of keratin.", zh: "看得见、涂指甲油的硬指甲，由角蛋白组成。" },
    mixUps: ["nail-bed", "matrix", "cuticle", "free-edge", "nail-root"],
    spots: [
      { figure: "nail-side", d: "M740 537 L830 488 L940 437 L1060 408 L1250 390 L1530 378", width: 34, dot: [1200, 394] },
      { figure: "nail-top", d: TOP_PLATE, dot: [400, 380] },
    ],
  },
  {
    id: "nail-bed",
    set: "nail",
    name: { en: "nail bed", zh: "甲床" },
    sayIt: "NAYL bed",
    meaning: { en: "Living skin under the nail plate. Its blood makes the nail look pink.", zh: "甲板下面的活皮肤，里面的血让指甲看起来是粉色。" },
    mixUps: ["nail-plate", "matrix", "hyponychium", "eponychium"],
    spots: [{ figure: "nail-side", d: "M1040 453 L1160 438 L1300 428 L1445 427", width: 30, dot: [1350, 430] }],
  },
  {
    id: "free-edge",
    set: "nail",
    name: { en: "free edge", zh: "游离缘" },
    sayIt: "FREE ej",
    meaning: { en: "The part of the nail past the fingertip. The part you cut and file.", zh: "超出指尖的指甲，就是你剪和锉的部分。" },
    within: ["nail-plate"],
    mixUps: ["hyponychium", "nail-bed", "lunula", "cuticle"],
    spots: [
      { figure: "nail-top", d: "M238 215 L238 170 C250 80 325 52 400 52 C475 52 550 80 562 170 L562 215 C520 165 460 145 400 145 C340 145 280 165 238 215Z", dot: [400, 100] },
      { figure: "nail-side", d: "M1502 379 L1540 378", width: 46 },
    ],
  },
  {
    id: "matrix",
    set: "nail",
    name: { en: "matrix", zh: "甲母质" },
    sayIt: "MAY-triks",
    meaning: { en: "Where new nail cells are made.", zh: "长出新指甲细胞的地方。" },
    mixUps: ["nail-bed", "nail-root", "eponychium", "lunula"],
    spots: [{ figure: "nail-side", d: "M668 552 Q684 584 740 577 Q800 560 860 522", width: 30, dot: [705, 578] }],
  },
  {
    id: "nail-root",
    set: "nail",
    name: { en: "nail root", zh: "甲根" },
    sayIt: "NAYL root",
    meaning: { en: "The part of the nail hidden under the skin at the base.", zh: "藏在指甲根部皮肤下面的那段指甲。" },
    within: ["nail-plate"],
    mixUps: ["matrix", "nail-bed", "eponychium", "free-edge"],
    spots: [{ figure: "nail-side", d: "M705 549 L800 502 L930 440", width: 30 }],
  },
  {
    id: "lunula",
    set: "nail",
    name: { en: "lunula", zh: "甲半月" },
    sayIt: "LOO-nyoo-luh",
    meaning: { en: "The pale half-moon at the base. It is the part of the matrix you can see.", zh: "指甲根部浅色的半月形，是看得见的那部分甲母质。" },
    within: ["nail-plate", "matrix"],
    mixUps: ["cuticle", "free-edge", "eponychium", "nail-bed"],
    spots: [{ figure: "nail-top", d: "M290 655 C300 575 350 550 400 550 C450 550 500 575 510 655 C480 672 440 678 400 678 C360 678 320 672 290 655Z", dot: [400, 610] }],
  },
  {
    id: "cuticle",
    set: "nail",
    name: { en: "cuticle", zh: "甲小皮" },
    sayIt: "KYOO-tih-kul",
    meaning: { en: "DEAD tissue stuck to the nail plate.", zh: "粘在甲板上的死皮。" },
    mixUps: ["eponychium", "hyponychium", "proximal-nail-fold", "lateral-nail-folds"],
    spots: [{ figure: "nail-side", d: "M1055 384 Q1000 382 955 399 L915 419", width: 20, dot: [1015, 383] }],
  },
  {
    id: "eponychium",
    set: "nail",
    name: { en: "eponychium", zh: "甲上皮" },
    sayIt: "ep-oh-NIK-ee-um",
    meaning: { en: "LIVING skin at the nail base. It makes the cuticle. Never cut it.", zh: "指甲根部的活皮肤，会产生甲小皮，绝不能剪。" },
    within: ["proximal-nail-fold"],
    mixUps: ["cuticle", "hyponychium", "matrix", "nail-bed"],
    spots: [{ figure: "nail-side", d: "M925 404 L860 432 L785 475 L715 522", width: 22, dot: [815, 458] }],
  },
  {
    id: "hyponychium",
    set: "nail",
    name: { en: "hyponychium", zh: "甲下皮" },
    sayIt: "hy-poh-NIK-ee-um",
    meaning: { en: "Living skin UNDER the free edge. It keeps germs out. Hypo = under.", zh: "游离缘下面的活皮肤，挡住细菌。hypo = 在下面。" },
    mixUps: ["eponychium", "nail-bed", "cuticle", "free-edge"],
    spots: [{ figure: "nail-side", d: "M1462 421 L1502 430", width: 34, dot: [1485, 428] }],
  },
  {
    id: "proximal-nail-fold",
    set: "nail",
    name: { en: "proximal nail fold", zh: "近端甲襞" },
    also: { en: "nail mantle", zh: "甲幔" },
    sayIt: "PROK-sih-mul NAYL fohld",
    meaning: { en: "The fold of skin at the nail base. It covers and protects the matrix.", zh: "指甲根部的皮肤褶，盖住并保护甲母质。" },
    mixUps: ["lateral-nail-folds", "eponychium", "cuticle", "hyponychium"],
    spots: [
      { figure: "nail-side", d: "M518 325 L760 345 L925 372 L945 396 L860 422 L730 500 L655 532 L640 520 L514 500Z", dot: [680, 380] },
      { figure: "nail-top", d: "M225 610 C250 672 325 690 400 690 C475 690 550 672 575 610 L600 640 C580 735 490 765 400 765 C310 765 220 735 200 640Z", dot: [400, 728] },
    ],
  },
  {
    id: "lateral-nail-folds",
    set: "nail",
    name: { en: "lateral nail folds", zh: "侧甲襞" },
    also: { en: "sidewalls", zh: "甲侧壁" },
    sayIt: "LAT-er-ul NAYL fohldz",
    meaning: { en: "The folds of skin on both sides of the nail. Lateral = side.", zh: "指甲两侧的皮肤褶。lateral = 侧面。" },
    mixUps: ["proximal-nail-fold", "nail-grooves", "cuticle", "hyponychium"],
    spots: [{ figure: "nail-top", d: "M205 230 L205 600 M595 230 L595 600", width: 40, dot: [205, 420] }],
  },
  {
    id: "nail-grooves",
    set: "nail",
    name: { en: "nail grooves", zh: "甲沟" },
    sayIt: "NAYL groovz",
    meaning: { en: "The thin tracks along both sides, between the nail and the skin.", zh: "指甲两侧、甲板和皮肤之间的细沟。" },
    mixUps: ["lateral-nail-folds", "proximal-nail-fold", "free-edge", "lunula"],
    spots: [{ figure: "nail-top", d: "M231 215 L231 595 M569 215 L569 595", width: 13 }],
  },

  // --- Skin ---
  {
    id: "epidermis",
    set: "skin",
    name: { en: "epidermis", zh: "表皮" },
    sayIt: "ep-uh-DUR-mis",
    meaning: { en: "The top layer of skin. It has no blood vessels. Epi = on top.", zh: "皮肤的最上层，没有血管。epi = 在上面。" },
    mixUps: ["dermis", "subcutaneous-tissue", "stratum-corneum", "reticular-layer"],
    spots: [{ figure: "skin", d: "M42 500 C53 501 86 505 110 507 C134 509 160 513 185 512 C210 511 236 503 260 500 C284 497 305 492 330 492 C355 492 383 497 410 500 C437 503 463 509 490 509 C517 510 545 505 570 503 C595 501 621 497 640 498 C659 499 674 500 685 508 C696 516 703 530 708 545 C713 560 713 591 714 600 L664 828 L664 828 C660 822 651 802 640 794 C629 786 614 779 600 780 C586 781 569 790 556 802 C543 814 536 840 524 854 C512 868 496 882 484 884 C472 886 461 876 450 864 C439 852 431 824 420 812 C409 800 397 794 384 794 C372 794 356 801 345 812 C334 823 328 849 316 862 C304 875 290 890 275 890 C260 890 240 877 226 864 C213 851 205 824 194 812 C183 800 171 791 160 791 C149 791 136 801 126 812 C116 823 111 846 102 858 C94 870 85 883 75 886 C65 889 48 879 42 878Z M806 600 C809 592 815 566 822 552 C829 538 837 524 850 514 C863 504 881 498 900 494 C919 490 935 487 965 489 C995 491 1041 505 1080 504 C1119 503 1162 489 1200 484 C1238 479 1292 476 1310 474 L1310 867 C1307 863 1297 853 1290 840 C1283 828 1275 803 1266 792 C1257 781 1245 774 1235 773 C1225 772 1214 779 1206 786 C1198 793 1193 802 1186 815 C1179 828 1173 852 1164 862 C1156 872 1146 878 1135 877 C1124 876 1111 867 1100 854 C1089 841 1080 813 1068 800 C1056 788 1043 779 1030 779 C1017 779 1001 788 990 800 C979 812 974 838 964 850 C954 862 941 873 930 873 C919 873 909 864 898 852 C887 840 878 812 866 800 C854 788 839 779 825 779 C811 779 791 790 780 800 C769 811 762 835 758 842Z", dot: [950, 680] }],
  },
  {
    id: "stratum-corneum",
    set: "skin",
    name: { en: "stratum corneum", zh: "角质层" },
    sayIt: "STRAT-um KOR-nee-um",
    meaning: { en: "The outermost layer of the epidermis. Its cells are dead.", zh: "表皮的最外层，由死细胞组成。" },
    within: ["epidermis"],
    mixUps: ["basal-layer", "dermis", "reticular-layer", "subcutaneous-tissue"],
    spots: [{ figure: "skin", d: "M42 522 L200 532 L320 513 L500 530 L680 525 M860 513 L1080 523 L1310 500", width: 42, dot: [320, 515] }],
  },
  {
    id: "basal-layer",
    set: "skin",
    name: { en: "basal layer", zh: "基底层" },
    also: { en: "stratum basale / germinativum", zh: "生发层" },
    sayIt: "BAY-zul LAY-er",
    meaning: { en: "The bottom of the epidermis. New skin cells are made here.", zh: "表皮的最底层，新的皮肤细胞在这里产生。" },
    within: ["epidermis"],
    mixUps: ["stratum-corneum", "reticular-layer", "dermis", "subcutaneous-tissue"],
    spots: [{ figure: "skin", d: "M42 864 C48 865 65 875 75 872 C85 869 94 856 102 844 C111 832 116 809 126 798 C136 787 149 777 160 777 C171 777 183 786 194 798 C205 810 213 837 226 850 C240 863 260 876 275 876 C290 876 304 861 316 848 C328 835 334 809 345 798 C356 787 372 780 384 780 C397 780 409 786 420 798 C431 810 439 838 450 850 C461 862 472 872 484 870 C496 868 512 854 524 840 C536 826 543 800 556 788 C569 776 586 767 600 766 C614 765 629 772 640 780 C651 788 660 808 664 814 M758 828 C762 821 769 797 780 786 C791 776 811 765 825 765 C839 765 854 774 866 786 C878 798 887 826 898 838 C909 850 919 859 930 859 C941 859 954 848 964 836 C974 824 979 798 990 786 C1001 774 1017 765 1030 765 C1043 765 1056 774 1068 786 C1080 799 1089 827 1100 840 C1111 853 1124 862 1135 863 C1146 864 1159 851 1164 848 M1206 772 C1211 770 1225 758 1235 759 C1245 760 1257 767 1266 778 C1275 789 1283 814 1290 826 C1297 839 1307 849 1310 853", width: 30 }],
  },
  {
    id: "dermis",
    set: "skin",
    name: { en: "dermis", zh: "真皮" },
    sayIt: "DUR-mis",
    meaning: { en: "The layer under the epidermis. It has blood vessels and nerves.", zh: "表皮下面的那一层，有血管和神经。" },
    mixUps: ["epidermis", "subcutaneous-tissue", "stratum-corneum", "basal-layer"],
    spots: [{ figure: "skin", d: "M42 932 C47 933 63 939 72 936 C81 933 90 927 98 916 C106 905 110 885 120 872 C130 859 146 840 160 840 C174 840 190 860 202 874 C214 888 218 910 230 922 C242 934 261 946 275 947 C289 948 303 941 314 930 C325 919 330 895 342 880 C354 865 371 840 386 840 C401 840 420 868 432 882 C444 896 447 914 456 924 C465 934 475 941 485 941 C495 941 508 937 518 926 C528 916 537 892 546 878 C555 864 561 852 570 844 C579 836 591 830 602 830 C613 830 627 838 636 844 C645 850 652 864 655 868 L748 878 C752 873 761 859 772 850 C783 842 799 828 812 827 C825 826 840 835 852 846 C864 857 873 881 882 894 C891 907 896 916 904 922 C912 928 923 932 932 931 C941 930 951 925 960 914 C969 904 978 880 986 868 C994 856 1002 846 1010 840 C1018 834 1026 831 1035 832 C1044 833 1054 838 1062 848 C1071 858 1078 880 1086 892 C1094 904 1101 914 1110 920 C1119 926 1131 929 1140 929 C1149 929 1159 927 1166 918 C1173 909 1178 889 1184 874 C1190 859 1195 838 1204 828 C1213 818 1225 811 1236 812 C1247 813 1259 821 1268 832 C1277 843 1285 868 1292 880 C1299 892 1307 898 1310 902 L1310 1447 L42 1447Z", dot: [330, 1210] }],
  },
  {
    id: "reticular-layer",
    set: "skin",
    name: { en: "reticular layer", zh: "网状层" },
    sayIt: "reh-TIK-yuh-lur LAY-er",
    meaning: { en: "The deeper layer of the dermis. It holds glands and hair roots.", zh: "真皮较深的一层，有腺体和毛根。" },
    within: ["dermis"],
    mixUps: ["basal-layer", "stratum-corneum", "epidermis", "subcutaneous-tissue"],
    spots: [{ figure: "skin", d: "M42 985 L1310 985 L1310 1447 L42 1447Z" }],
  },
  {
    id: "subcutaneous-tissue",
    set: "skin",
    name: { en: "subcutaneous tissue", zh: "皮下组织" },
    sayIt: "sub-kyoo-TAY-nee-us TISH-oo",
    meaning: { en: "Fat and connective tissue under the dermis. Sub = under.", zh: "真皮下面的脂肪和结缔组织。sub = 在下面。" },
    mixUps: ["dermis", "epidermis", "reticular-layer", "sebaceous-gland"],
    spots: [{ figure: "skin", d: "M42 1447 L1310 1447 L1310 1916 L42 1916Z", dot: [775, 1690] }],
  },
  {
    id: "sebaceous-gland",
    set: "skin",
    name: { en: "sebaceous gland", zh: "皮脂腺" },
    also: { en: "oil gland", zh: "油腺" },
    sayIt: "sih-BAY-shus gland",
    meaning: { en: "Makes sebum, the skin's natural oil. It sits next to a hair.", zh: "分泌皮脂（皮肤天然的油），长在毛发旁边。" },
    within: ["dermis", "reticular-layer"],
    mixUps: ["sweat-gland", "subcutaneous-tissue", "basal-layer", "epidermis"],
    spots: [{ figure: "skin", d: "M762 876 Q880 890 897 980 Q880 1045 885 1090 Q845 1168 795 1168 Q732 1150 730 1085 Q762 1000 750 920Z", dot: [815, 1020] }],
  },
  {
    id: "sweat-gland",
    set: "skin",
    name: { en: "sweat gland", zh: "汗腺" },
    also: { en: "sudoriferous gland", zh: "汗腺" },
    sayIt: "SWET gland",
    meaning: { en: "A coiled tube that makes sweat to cool the body.", zh: "一团卷曲的管子，分泌汗液给身体降温。" },
    within: ["dermis", "reticular-layer", "subcutaneous-tissue"],
    mixUps: ["sebaceous-gland", "basal-layer", "epidermis", "stratum-corneum"],
    spots: [{ figure: "skin", d: "M940 1468 A156 112 0 1 0 1252 1468 A156 112 0 1 0 940 1468Z M118 1485 A138 125 0 1 0 394 1485 A138 125 0 1 0 118 1485Z", dot: [1097, 1470] }],
  },

  // --- Bones ---
  {
    id: "humerus",
    set: "bones",
    name: { en: "humerus", zh: "肱骨" },
    sayIt: "HYOO-muh-rus",
    meaning: { en: "The one big bone of the upper arm.", zh: "上臂唯一的一根大骨头。" },
    mixUps: ["femur", "radius", "ulna", "tibia"],
    spots: [{ figure: "arm", d: "M662 255 L668 540 L672 870", width: 105, dot: [668, 560] }],
  },
  {
    id: "radius",
    set: "bones",
    name: { en: "radius", zh: "桡骨" },
    sayIt: "RAY-dee-us",
    meaning: { en: "The forearm bone on the THUMB side.", zh: "前臂靠拇指那一侧的骨头。" },
    mixUps: ["ulna", "humerus", "tibia", "fibula"],
    spots: [{ figure: "forearm", d: "M625 960 L598 1060 L560 1180 L543 1300 L535 1455", width: 66, dot: [562, 1180] }],
  },
  {
    id: "ulna",
    set: "bones",
    name: { en: "ulna", zh: "尺骨" },
    sayIt: "UL-nuh",
    meaning: { en: "The forearm bone on the LITTLE-FINGER side.", zh: "前臂靠小指那一侧的骨头。" },
    mixUps: ["radius", "humerus", "fibula", "tibia"],
    spots: [{ figure: "forearm", d: "M688 945 L662 1040 L645 1200 L640 1340 L608 1470", width: 62, dot: [650, 1080] }],
  },
  {
    id: "carpals",
    set: "bones",
    name: { en: "carpals", zh: "腕骨" },
    also: { en: "carpus", zh: "腕部" },
    sayIt: "KAR-pulz",
    meaning: { en: "The 8 small bones of the wrist.", zh: "手腕的 8 块小骨头。" },
    mixUps: ["metacarpals", "tarsals", "phalanges", "metatarsals"],
    spots: [
      { figure: "hand", d: "M345 1440 L450 1370 L600 1352 L690 1342 L792 1395 L792 1470 L725 1512 L722 1570 L620 1612 L540 1627 L470 1622 L415 1575 L335 1547 L325 1490Z", dot: [530, 1490] },
      { figure: "forearm", d: "M462 1530 A84 58 0 1 0 630 1530 A84 58 0 1 0 462 1530Z", dot: [545, 1530] },
    ],
  },
  {
    id: "metacarpals",
    set: "bones",
    name: { en: "metacarpals", zh: "掌骨" },
    also: { en: "metacarpus", zh: "掌部" },
    sayIt: "met-uh-KAR-pulz",
    meaning: { en: "The 5 long bones in the palm.", zh: "手掌里的 5 根长骨。" },
    mixUps: ["carpals", "phalanges", "metatarsals", "tarsals"],
    spots: [
      { figure: "hand", d: "M248 1035 L350 1390 M412 870 L490 1330 M575 830 L606 1330 M742 865 L705 1330 M890 1135 L800 1400", width: 100, dot: [590, 1080] },
      { figure: "forearm", d: "M462 1545 L405 1608 M492 1585 L445 1700 M528 1585 L505 1730 M564 1590 L562 1740 M602 1580 L617 1700", width: 38, dot: [515, 1665] },
    ],
  },
  {
    id: "phalanges",
    set: "bones",
    name: { en: "phalanges", zh: "指骨 / 趾骨" },
    sayIt: "fuh-LAN-jeez",
    meaning: { en: "The bones of the fingers AND the toes. 14 in each hand, 14 in each foot.", zh: "手指和脚趾的骨头。每只手 14 块，每只脚 14 块。" },
    mixUps: ["metacarpals", "metatarsals", "carpals", "tarsals"],
    spots: [
      { figure: "hand", d: "M82 505 L225 960 M248 195 L385 780 M540 85 L572 720 M805 190 L752 755 M1035 695 L915 1045", width: 105, dot: [570, 590] },
      { figure: "foot", d: "M490 490 L528 695 M597 330 L602 610 M663 300 L672 575 M770 220 L768 530 M912 215 L955 555", width: 88, dot: [950, 460] },
      { figure: "forearm", d: "M385 1645 L340 1725 M435 1745 L370 1900 M500 1770 L467 1950 M561 1770 L561 1945 M618 1735 L633 1895", width: 42, dot: [487, 1830] },
    ],
  },
  {
    id: "femur",
    set: "bones",
    name: { en: "femur", zh: "股骨" },
    also: { en: "thigh bone", zh: "大腿骨" },
    sayIt: "FEE-mur",
    meaning: { en: "The thigh bone. The longest bone in the body.", zh: "大腿骨，全身最长的骨头。" },
    mixUps: ["tibia", "humerus", "fibula", "patella"],
    spots: [
      { figure: "thigh", d: FEMUR, dot: [245, 780] },
      { figure: "leg", d: FEMUR, dot: [290, 1000] },
    ],
  },
  {
    id: "patella",
    set: "bones",
    name: { en: "patella", zh: "髌骨" },
    also: { en: "kneecap", zh: "膝盖骨" },
    sayIt: "puh-TEL-uh",
    meaning: { en: "The kneecap.", zh: "膝盖骨。" },
    mixUps: ["talus", "tibia", "femur", "carpals"],
    spots: [{ figure: "leg", d: "M315 1312 A80 80 0 1 0 475 1312 A80 80 0 1 0 315 1312Z", dot: [395, 1312] }],
  },
  {
    id: "tibia",
    set: "bones",
    name: { en: "tibia", zh: "胫骨" },
    also: { en: "shinbone", zh: "小腿前面的骨头" },
    sayIt: "TIB-ee-uh",
    meaning: { en: "The shinbone. The BIGGER of the two lower-leg bones.", zh: "小腿前面的骨头，两根里较粗的一根。" },
    mixUps: ["fibula", "femur", "ulna", "radius"],
    spots: [{ figure: "leg", d: "M242 1358 L262 1356 L290 1364 L326 1372 L352 1390 L378 1402 L402 1405 L432 1392 L463 1361 L456 1394 L436 1440 L427 1482 L426 1530 L430 1650 L456 1850 L482 2100 L504 2380 L416 2380 L394 2100 L368 1850 L344 1650 L324 1562 L312 1518 L298 1498 L284 1470 L264 1440 L250 1432 L240 1392Z", dot: [395, 1720] }],
  },
  {
    id: "fibula",
    set: "bones",
    name: { en: "fibula", zh: "腓骨" },
    also: { en: "calf bone", zh: "小腿外侧的骨头" },
    sayIt: "FIB-yoo-luh",
    meaning: { en: "The calf bone. The THINNER one, on the little-toe side.", zh: "小腿外侧较细的那根，靠小趾一侧。" },
    mixUps: ["tibia", "femur", "ulna", "radius"],
    spots: [{ figure: "leg", d: "M250 1440 L290 1580 L318 1750 L350 1920 L378 2100 L395 2300", width: 42, dot: [300, 1625] }],
  },
  {
    id: "tarsals",
    set: "bones",
    name: { en: "tarsals", zh: "跗骨" },
    sayIt: "TAR-sulz",
    meaning: { en: "The 7 bones at the back of the foot, including the ankle bone and heel.", zh: "脚后半部的 7 块骨头，包括距骨和跟骨。" },
    mixUps: ["carpals", "metatarsals", "metacarpals", "phalanges"],
    spots: [{ figure: "foot", d: "M681 1229 C678 1225 668 1214 665 1205 C662 1196 661 1185 661 1177 C661 1169 665 1165 665 1155 C665 1146 659 1128 661 1120 C663 1112 671 1110 675 1105 C679 1100 683 1098 687 1092 C691 1086 694 1077 697 1070 C700 1063 702 1055 705 1050 C708 1045 709 1043 715 1041 C721 1039 729 1040 740 1040 C751 1040 772 1043 782 1042 C792 1041 792 1035 800 1032 C808 1029 821 1024 830 1022 C839 1020 845 1024 852 1022 C860 1020 869 1017 875 1012 C881 1008 887 1003 890 995 C894 988 891 975 896 967 C901 960 909 954 920 950 C932 946 950 942 965 941 C980 940 999 938 1008 942 C1018 946 1017 959 1022 967 C1027 975 1036 983 1040 990 C1044 997 1044 1002 1044 1010 C1044 1018 1041 1028 1040 1040 C1039 1053 1039 1073 1040 1085 C1041 1097 1046 1104 1046 1112 C1046 1120 1038 1129 1040 1135 C1042 1141 1055 1143 1060 1150 C1065 1157 1070 1163 1071 1175 C1072 1187 1069 1208 1066 1220 C1063 1233 1061 1244 1055 1250 C1049 1256 1033 1252 1030 1257 C1027 1262 1036 1268 1035 1280 C1035 1292 1028 1320 1027 1328 L1027 1328 C1027 1333 1023 1350 1025 1360 C1027 1370 1037 1379 1040 1387 C1044 1395 1046 1398 1046 1408 C1047 1419 1046 1438 1043 1450 C1040 1462 1033 1471 1027 1480 C1021 1489 1012 1499 1007 1505 C1002 1511 999 1511 996 1516 C993 1521 993 1531 990 1537 C987 1544 984 1550 976 1555 C968 1560 947 1567 941 1569 L941 1569 C941 1573 941 1583 941 1595 C941 1607 941 1626 939 1640 C938 1654 935 1668 932 1680 C929 1692 926 1702 921 1712 C916 1722 909 1733 900 1738 C891 1743 874 1741 865 1744 C856 1748 856 1755 845 1759 C834 1763 816 1767 800 1769 C784 1771 762 1771 750 1769 C738 1767 736 1762 730 1755 C724 1749 716 1738 712 1730 C709 1722 711 1715 709 1707 C707 1700 703 1694 700 1685 C697 1676 693 1664 690 1655 C687 1646 682 1639 680 1630 C678 1621 677 1610 676 1600 C675 1590 674 1580 674 1570 C675 1560 678 1562 679 1540 C680 1518 679 1465 680 1440 C681 1415 684 1403 685 1390 C686 1377 685 1369 684 1360 C683 1351 678 1347 677 1335 C676 1323 680 1305 679 1290 C678 1276 671 1258 671 1248 C671 1238 679 1232 681 1229Z", dot: [855, 1400] }],
  },
  {
    id: "metatarsals",
    set: "bones",
    name: { en: "metatarsals", zh: "跖骨" },
    sayIt: "met-uh-TAR-sulz",
    meaning: { en: "The 5 long bones in the middle of the foot.", zh: "脚掌中间的 5 根长骨。" },
    mixUps: ["metacarpals", "tarsals", "phalanges", "carpals"],
    spots: [{ figure: "foot", d: "M528 765 L640 1140 M608 670 L710 1000 M688 640 L800 995 M772 600 L850 975 M955 620 L955 905", width: 84, dot: [785, 740] }],
  },
  {
    id: "talus",
    set: "bones",
    name: { en: "talus", zh: "距骨" },
    also: { en: "ankle bone", zh: "踝骨" },
    sayIt: "TAY-lus",
    meaning: { en: "The ankle bone. It meets the tibia and fibula at the ankle joint.", zh: "踝骨。它和胫骨、腓骨一起组成踝关节。" },
    within: ["tarsals"],
    mixUps: ["calcaneus", "patella", "fibula", "metatarsals"],
    spots: [{ figure: "ankle", d: "M890 1290 C890 1287 890 1279 892 1272 C894 1265 891 1254 900 1249 C909 1244 932 1240 945 1240 C958 1240 966 1247 980 1250 C994 1253 1018 1253 1027 1257 C1036 1262 1032 1270 1033 1277 C1034 1284 1033 1292 1032 1300 C1031 1309 1028 1323 1027 1328 L1027 1328 C1023 1327 1010 1322 1000 1319 C990 1317 978 1314 965 1313 C953 1312 935 1316 925 1315 C915 1314 911 1310 905 1306 C899 1302 893 1293 890 1290Z", dot: [965, 1280], note: { en: "Only a small edge of this bone shows from here.", zh: "从这里只能看到这块骨头的一小边。" } }],
  },
  {
    id: "calcaneus",
    set: "bones",
    name: { en: "calcaneus", zh: "跟骨" },
    also: { en: "heel bone", zh: "脚后跟的骨头" },
    sayIt: "kal-KAY-nee-us",
    meaning: { en: "The heel bone. It is one of the 7 tarsals.", zh: "脚后跟的骨头，是 7 块跗骨之一。" },
    within: ["tarsals"],
    mixUps: ["talus", "patella", "metatarsals", "tibia"],
    spots: [{ figure: "ankle", d: "M681 1229 C686 1229 701 1227 712 1227 C724 1227 738 1227 750 1230 C762 1233 774 1237 783 1243 C792 1249 797 1257 803 1264 C810 1271 814 1281 822 1286 C830 1291 840 1292 850 1292 C860 1292 873 1286 880 1286 C887 1286 888 1289 890 1290 L890 1290 C893 1293 899 1302 905 1306 C911 1310 915 1314 925 1315 C935 1316 953 1312 965 1313 C978 1314 990 1317 1000 1319 C1010 1322 1023 1327 1027 1328 L1027 1328 C1027 1333 1023 1350 1025 1360 C1027 1370 1037 1379 1040 1387 C1044 1395 1046 1398 1046 1408 C1047 1419 1046 1438 1043 1450 C1040 1462 1033 1471 1027 1480 C1021 1489 1012 1499 1007 1505 C1002 1511 999 1511 996 1516 C993 1521 993 1531 990 1537 C987 1544 984 1550 976 1555 C968 1560 947 1567 941 1569 L941 1569 C941 1573 941 1583 941 1595 C941 1607 941 1626 939 1640 C938 1654 935 1668 932 1680 C929 1692 926 1702 921 1712 C916 1722 909 1733 900 1738 C891 1743 874 1741 865 1744 C856 1748 856 1755 845 1759 C834 1763 816 1767 800 1769 C784 1771 762 1771 750 1769 C738 1767 736 1762 730 1755 C724 1749 716 1738 712 1730 C709 1722 711 1715 709 1707 C707 1700 703 1694 700 1685 C697 1676 693 1664 690 1655 C687 1646 682 1639 680 1630 C678 1621 677 1610 676 1600 C675 1590 674 1580 674 1570 C675 1560 678 1562 679 1540 C680 1518 679 1465 680 1440 C681 1415 684 1403 685 1390 C686 1377 685 1369 684 1360 C683 1351 678 1347 677 1335 C676 1323 680 1305 679 1290 C678 1276 671 1258 671 1248 C671 1238 679 1232 681 1229Z", dot: [830, 1520] }],
  },

  // --- Muscles ---
  {
    id: "abductors",
    set: "muscles",
    name: { en: "abductors", zh: "外展肌" },
    sayIt: "ab-DUK-turz",
    meaning: { en: "Spread the fingers APART. Ab = away.", zh: "把手指分开。ab = 离开。" },
    clue: { en: "These muscles spread the fingers apart.", zh: "这些肌肉把手指分开。" },
    mixUps: ["adductors", "flexors", "extensors", "pronators"],
    spots: [{ figure: "fingers-apart" }],
  },
  {
    id: "adductors",
    set: "muscles",
    name: { en: "adductors", zh: "内收肌" },
    sayIt: "uh-DUK-turz",
    meaning: { en: "Bring the fingers TOGETHER. Ad = add together.", zh: "把手指并拢。ad = 加在一起。" },
    clue: { en: "These muscles bring the fingers together.", zh: "这些肌肉把手指并拢。" },
    mixUps: ["abductors", "extensors", "supinator", "flexors"],
    spots: [{ figure: "fingers-together" }],
  },
  {
    id: "flexors",
    set: "muscles",
    name: { en: "flexors", zh: "屈肌" },
    sayIt: "FLEK-surz",
    meaning: { en: "BEND the wrist and fingers. They are on the palm side.", zh: "让手腕和手指弯曲。在手掌那一侧。" },
    clue: { en: "These muscles bend the wrist and fingers.", zh: "这些肌肉让手腕和手指弯曲。" },
    mixUps: ["extensors", "abductors", "pronators", "supinator"],
    spots: [{ figure: "arm-front", d: "M325 1010 C332 1011 352 1016 365 1018 C378 1020 390 1027 402 1024 C415 1021 427 1009 440 1001 C453 993 467 985 480 976 C493 968 513 954 520 950 L520 950 C524 955 536 969 542 978 C548 987 555 1001 558 1006 L558 1006 C556 1013 552 1033 546 1048 C540 1063 531 1081 523 1095 C515 1109 509 1117 500 1130 C491 1143 476 1162 467 1174 C458 1186 455 1189 445 1202 C435 1215 415 1237 405 1250 C395 1263 393 1269 386 1280 C379 1291 368 1312 364 1318 L364 1318 C358 1317 341 1312 330 1309 C319 1306 310 1305 300 1301 C290 1297 280 1290 270 1285 C260 1280 243 1273 238 1271 L238 1271 C240 1267 244 1260 250 1248 C256 1236 266 1216 273 1200 C280 1184 286 1167 290 1150 C295 1133 296 1116 300 1100 C304 1084 308 1067 312 1052 C316 1037 323 1017 325 1010Z" }],
  },
  {
    id: "extensors",
    set: "muscles",
    name: { en: "extensors", zh: "伸肌" },
    sayIt: "ek-STEN-surz",
    meaning: { en: "STRAIGHTEN a joint. They are on the back of the forearm.", zh: "让关节伸直。在前臂背面。" },
    clue: { en: "These muscles straighten the wrist and fingers.", zh: "这些肌肉让手腕和手指伸直。" },
    mixUps: ["flexors", "adductors", "supinator", "pronators"],
    spots: [{ figure: "arm-back", d: "M530 905 C536 904 553 903 565 900 C577 897 589 896 602 889 C615 882 630 870 645 860 C660 850 683 833 690 828 L690 828 C694 833 708 849 716 860 C724 871 733 884 739 895 C745 906 748 916 751 928 C754 941 756 956 758 970 C760 984 763 997 765 1010 C768 1023 769 1034 773 1050 C778 1066 785 1088 792 1108 C799 1128 807 1150 815 1172 C823 1194 834 1227 838 1238 L838 1238 C832 1241 812 1250 802 1256 C792 1262 788 1270 780 1274 C772 1278 763 1279 755 1281 C747 1284 734 1288 730 1289 L730 1289 C725 1282 711 1260 700 1245 C689 1230 678 1216 665 1197 C652 1178 635 1152 622 1132 C610 1112 600 1096 590 1078 C580 1060 570 1041 562 1022 C555 1003 550 985 545 965 C540 946 533 915 530 905Z" }],
  },
  {
    id: "pronators",
    set: "muscles",
    name: { en: "pronators", zh: "旋前肌" },
    sayIt: "PROH-nay-turz",
    meaning: { en: "Turn the palm DOWN.", zh: "把手掌翻向下。" },
    clue: { en: "These muscles turn the palm down.", zh: "这些肌肉把手掌翻向下。" },
    mixUps: ["supinator", "flexors", "abductors", "extensors"],
    spots: [{ figure: "palm-down" }],
  },
  {
    id: "supinator",
    set: "muscles",
    name: { en: "supinator", zh: "旋后肌" },
    sayIt: "SOO-puh-nay-tur",
    meaning: { en: "Turns the palm UP, like holding a bowl of soup.", zh: "把手掌翻向上，像端一碗汤（soup）。" },
    clue: { en: "This muscle turns the palm up.", zh: "这块肌肉把手掌翻向上。" },
    mixUps: ["pronators", "flexors", "extensors", "adductors"],
    spots: [{ figure: "palm-up" }],
  },
  {
    id: "gastrocnemius",
    set: "muscles",
    name: { en: "gastrocnemius", zh: "腓肠肌" },
    also: { en: "calf muscle", zh: "小腿肚肌肉" },
    sayIt: "gas-truk-NEE-mee-us",
    meaning: { en: "The big calf muscle. It lifts the heel and points the foot DOWN. That movement is called plantar flexion.", zh: "小腿肚的大肌肉，抬起脚跟、让脚尖向下。这个动作叫跖屈（plantar flexion）。" },
    clue: { en: "This muscle lifts the heel when you stand on your toes.", zh: "踮脚时，这块肌肉把脚跟抬起来。" },
    mixUps: ["tibialis-anterior", "flexors", "extensors", "abductors"],
    spots: [{ figure: "lower-leg", d: "M636 284 C638 294 645 327 650 345 C655 363 660 378 665 392 C670 406 676 417 680 430 C684 443 687 455 690 470 C693 485 696 503 698 520 C700 537 702 553 703 570 C704 587 704 603 703 620 C702 637 700 653 697 670 C694 687 690 704 685 720 C681 736 676 752 670 765 C665 778 655 792 652 797 L652 797 C651 792 648 778 646 765 C644 752 643 736 641 720 C639 704 638 687 635 670 C632 653 629 637 625 620 C621 603 616 585 612 570 C608 555 605 548 603 530 C601 512 600 482 600 460 C600 438 599 420 601 400 C603 380 606 357 610 340 C614 323 620 307 624 298 C628 289 634 286 636 284Z", dot: [655, 520], note: { en: "Only the inner edge of this muscle shows from here.", zh: "从这里只能看到这块肌肉的内侧边缘。" } }],
  },
  {
    id: "tibialis-anterior",
    set: "muscles",
    name: { en: "tibialis anterior", zh: "胫骨前肌" },
    sayIt: "tib-ee-AL-is an-TEER-ee-ur",
    meaning: { en: "On the front of the shin. It lifts the foot UP. That movement is called dorsiflexion.", zh: "在小腿前面，把脚向上抬。这个动作叫背屈（dorsiflexion）。" },
    clue: { en: "This muscle lifts the foot up toward the shin.", zh: "这块肌肉把脚向小腿方向抬起。" },
    mixUps: ["gastrocnemius", "extensors", "flexors", "adductors"],
    spots: [{ figure: "lower-leg", d: "M441 285 C442 282 440 272 445 268 C450 264 462 259 470 259 C478 259 488 258 495 266 C502 275 505 296 510 310 C515 324 520 338 525 352 C530 367 536 384 539 397 C543 410 544 416 546 430 C548 444 548 460 549 480 C550 500 550 527 551 550 C552 573 553 595 553 620 C553 645 553 673 553 700 C553 727 552 753 551 780 C550 807 550 837 549 860 C549 883 549 903 548 920 C548 937 546 955 546 962 L546 962 C543 963 535 967 530 968 C525 969 517 969 514 969 L514 969 C513 965 511 954 508 942 C505 930 501 913 497 898 C493 883 490 869 485 850 C481 831 474 807 470 785 C466 763 463 741 460 720 C457 699 455 680 452 660 C449 640 446 618 444 600 C442 582 440 572 439 550 C438 528 438 498 438 470 C438 442 439 411 439 380 C440 349 441 301 441 285Z", dot: [500, 620] }],
  },
]

/** A Kelly Pang question shown next to a picture. */
export type PictureQuestion = {
  /** Id in question-bank/kelly-pang-portal/questions.json. */
  questionId: string
  figure: AnatomyFigureId
  /** The part to mark. Left out when the question is about the whole picture. */
  termId?: string
}

const kp = (number: string, figure: AnatomyFigureId, termId?: string): PictureQuestion => ({
  questionId: `kp-2-${number}`,
  figure,
  termId,
})

/** A part's card shows its first question here, so put one that names the part first. */
export const PICTURE_QUESTIONS: readonly PictureQuestion[] = [
  // Nail
  kp("001", "nail-side", "nail-plate"),
  kp("002", "nail-side", "matrix"),
  kp("003", "nail-top", "nail-plate"),
  kp("004", "nail-side", "nail-bed"),
  kp("005", "nail-top", "free-edge"),
  kp("006", "nail-side", "nail-root"),
  kp("007", "nail-top", "lunula"),
  kp("008", "nail-side", "eponychium"),
  kp("009", "nail-side", "cuticle"),
  kp("011", "nail-side", "hyponychium"),
  kp("012", "nail-top", "lateral-nail-folds"),
  kp("013", "nail-top", "proximal-nail-fold"),
  kp("014", "nail-top", "nail-grooves"),
  kp("016", "nail-side", "proximal-nail-fold"),
  kp("017", "nail-side", "nail-plate"),
  kp("018", "nail-side", "nail-bed"),
  kp("064", "nail-side", "matrix"),
  kp("093", "nail-top", "nail-plate"),
  kp("095", "nail-side", "matrix"),
  kp("096", "nail-top", "lunula"),
  kp("097", "nail-side", "proximal-nail-fold"),
  kp("098", "nail-side", "hyponychium"),
  // Skin
  kp("023", "skin", "epidermis"),
  kp("024", "skin", "dermis"),
  kp("026", "skin", "stratum-corneum"),
  kp("027", "skin", "basal-layer"),
  kp("028", "skin", "subcutaneous-tissue"),
  kp("029", "skin", "sweat-gland"),
  kp("031", "skin", "sebaceous-gland"),
  kp("100", "skin", "epidermis"),
  kp("105", "skin", "dermis"),
  kp("125", "skin", "reticular-layer"),
  // Bones
  kp("065", "hand"),
  kp("066", "hand", "carpals"),
  kp("067", "hand", "metacarpals"),
  kp("068", "hand", "phalanges"),
  kp("069", "hand", "phalanges"),
  kp("070", "forearm", "radius"),
  kp("071", "forearm", "ulna"),
  kp("072", "arm", "humerus"),
  kp("073", "thigh", "femur"),
  kp("074", "leg", "patella"),
  kp("075", "leg", "tibia"),
  kp("076", "leg", "fibula"),
  kp("077", "foot", "tarsals"),
  kp("078", "foot", "metatarsals"),
  kp("079", "foot", "phalanges"),
  kp("120", "ankle", "talus"),
  kp("126", "foot", "tarsals"),
  // Muscles
  kp("080", "fingers-apart", "abductors"),
  kp("081", "fingers-together", "adductors"),
  kp("082", "palm-down", "pronators"),
  kp("083", "palm-up", "supinator"),
  kp("084", "arm-front", "flexors"),
  kp("085", "arm-back", "extensors"),
  kp("090", "lower-leg", "gastrocnemius"),
  kp("130", "lower-leg", "tibialis-anterior"),
  kp("086", "lower-leg", "gastrocnemius"),
  kp("087", "lower-leg", "tibialis-anterior"),
]
