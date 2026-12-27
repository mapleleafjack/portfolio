// Poi head from stock parts: clear tube + 2 tapered rubber bungs + EVA foam collars + M4 eyebolt.
// Reference model for checking fit (not for printing). Units mm, board coordinates
// from 3D_PCB2_2026-10-25.obj (X -11.4..10.5, length Y -6.1..50.8, parts+LiPo Z -8.2..1.9).
// Optional: set PART="plug" to print a plug instead of buying a bung.
// PART: "assembly" | "plug"

PART = "assembly";
$fn = 96;

bx0 = -11.4; bx1 = 10.5; by0 = -6.1; by1 = 50.8; bz0 = -8.2; bz1 = 1.9;
cx = (bx0 + bx1) / 2;
cz = (bz0 + bz1) / 2;

tube_od = 32;  tube_id = 28;  tube_l = 90;     // buy: clear PC/PETG/acrylic tube 32x28, cut to 90
bung_d_small = 26; bung_d_large = 30;           // buy: tapered stopper for 28 mm bore
bung_depth = 12; bung_head = 3;
y_led_in  = by0 - 3;                            // LED-end bung inner face
y_tube0   = y_led_in - bung_depth;
y_tube1   = y_tube0 + tube_l;
y_tail_in = y_tube1 - bung_depth;               // tail bung inner face

foam_t = 6; foam_ys = [22, 36, 48];             // EVA foam collars; cut windows over the LEDs
win_w = (bx1 - bx0) + 0.6; win_h = (bz1 - bz0) + 0.6;

module tube() {
    translate([0, y_tube0, 0]) rotate([-90, 0, 0]) difference() {
        cylinder(d = tube_od, h = tube_l);
        translate([0, 0, -1]) cylinder(d = tube_id, h = tube_l + 2);
    }
}
module bung(dir) {              // dir=+1 faces tail end (+Y), -1 LED end
    y_in = dir > 0 ? y_tail_in : y_led_in;
    translate([0, y_in, 0]) rotate([dir > 0 ? -90 : 90, 0, 0]) {
        translate([0, 0, -0.01]) cylinder(d1 = bung_d_small, d2 = bung_d_large, h = bung_depth);
        translate([0, 0, bung_depth]) cylinder(d = tube_od, h = bung_head);
    }
}
module eyebolt() {
    translate([0, y_tail_in, 0]) rotate([-90, 0, 0]) {
        translate([0, 0, 2]) cylinder(d = 4, h = bung_depth + bung_head + 6);        // M4 shank
        cylinder(d = 16, h = 1.2);                                                    // inside washer
        translate([0, 0, bung_depth + bung_head + 6]) rotate([90, 0, 0])
            rotate_extrude() translate([4, 0]) circle(d = 2);                         // eye
    }
}
module foam() {
    for (y = foam_ys) translate([0, y, 0]) difference() {
        rotate([-90, 0, 0]) cylinder(d = tube_id - 0.4, h = foam_t);
        translate([-win_w / 2, -1, -win_h / 2]) cube([win_w, foam_t + 2, win_h]);
    }
}
module plug() {                 // printable replacement for a bung (TPU/PETG), print head down
    cylinder(d1 = bung_d_small, d2 = bung_d_large, h = bung_depth);
    translate([0, 0, bung_depth]) cylinder(d = tube_od, h = bung_head);
}

module assembly() {
    translate([cx, 0, cz]) {
        color("lightblue", 0.35) tube();
        color("saddlebrown") { bung(1); bung(-1); }
        color("silver") eyebolt();
        color("darkorange") foam();
    }
}

if (PART == "assembly") assembly();
if (PART == "plug") plug();
