document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('xaphoonCanvas');
    const ctx = canvas.getContext('2d');
    const saveButton = document.getElementById('saveButton');

    // --- Configuration ---
    const WIDTH = 100;
    const HEIGHT = 385; // Increased height to fit 9 holes
    canvas.height = HEIGHT; // Set canvas height dynamically

    const NUM_FRONT_HOLES = 9;
    const HOLE_RADIUS = 12;
    const X_CENTER = WIDTH / 2;
    const OFFSET_AMOUNT = 20; // Horizontal offset for the second hole (Index 1)

    // Define X positions for all 9 holes. Hole 1 (Index 1) is offset right.
    const HOLE_X_POSITIONS = [
        X_CENTER,           // Hole 0
        X_CENTER + OFFSET_AMOUNT, // Hole 1 - OFFSET
        X_CENTER,           // Hole 2
        X_CENTER,           // Hole 3
        X_CENTER,           // Hole 4
        X_CENTER,           // Hole 5
        X_CENTER,           // Hole 6
        X_CENTER,           // Hole 7
        X_CENTER            // Hole 8 (The new 9th hole)
    ];

    // UPDATED Y POSITIONS for 9 holes (5, gap, 4)
    const HOLE_Y_POSITIONS = [
        40,      // Hole 0
        75,      // Hole 1
        110,     // Hole 2
        145,     // Hole 3
        180,     // Hole 4 (End of first group of 5)
        
        240,     // Hole 5 (Start of second group of 4, with a large gap)
        275,     // Hole 6
        310,     // Hole 7
        345      // Hole 8 (The new 9th hole)
    ];

    // FINGERING STATES: 0: Empty, 1: Full, 2: Right-Half, 3: Left-Half
    const FINGERING_CYCLE = 4;

    // --- State/Data Model ---
    // Initialize state array for 9 holes
    let holeStates = new Array(NUM_FRONT_HOLES).fill(0); 

    // --- Drawing Utility Function (Remains the same) ---

    function drawHole(cx, cy, state) {
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 2;

        // 1. Draw the basic white circle outline
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(cx, cy, HOLE_RADIUS, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (state === 1) {
            // State 1: Full Finger (Filled Black)
            ctx.fillStyle = 'black';
            ctx.beginPath();
            ctx.arc(cx, cy, HOLE_RADIUS, 0, Math.PI * 2);
            ctx.fill();
        } else if (state === 2 || state === 3) {
            // State 2 & 3: Half-Fingering
            ctx.fillStyle = 'black';
            ctx.beginPath();

            let startAngle, endAngle;
            
            if (state === 2) { 
                // State 2: Right-Half (Black Right)
                startAngle = Math.PI * 1.5; 
                endAngle = Math.PI * 0.5;
                ctx.arc(cx, cy, HOLE_RADIUS, startAngle, endAngle, false); 
            } else { 
                // State 3: Left-Half (Black Left)
                startAngle = Math.PI * 0.5;
                endAngle = Math.PI * 1.5; 
                ctx.arc(cx, cy, HOLE_RADIUS, startAngle, endAngle, false); 
            }
            
            ctx.lineTo(cx, cy); 
            ctx.closePath();
            ctx.fill();

            // Redraw the center line and outline for clarity
            ctx.strokeStyle = 'black';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx, cy - HOLE_RADIUS);
            ctx.lineTo(cx, cy + HOLE_RADIUS);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.arc(cx, cy, HOLE_RADIUS, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    // --- Drawing Function ---

    function drawXaphoonChart() {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        for (let i = 0; i < NUM_FRONT_HOLES; i++) {
            const holeX = HOLE_X_POSITIONS[i];
            const holeY = HOLE_Y_POSITIONS[i];
            drawHole(holeX, holeY, holeStates[i]);
        }
    }

    function draw() {
        drawXaphoonChart();
    }

    // --- Event Handlers (Click and Save) ---
    
    canvas.addEventListener('click', (event) => {
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        for (let i = 0; i < NUM_FRONT_HOLES; i++) {
            const holeX = HOLE_X_POSITIONS[i];
            const holeY = HOLE_Y_POSITIONS[i];
            
            const distanceSquared = (x - holeX) ** 2 + (y - holeY) ** 2;
            
            if (distanceSquared <= HOLE_RADIUS ** 2) {
                holeStates[i] = (holeStates[i] + 1) % FINGERING_CYCLE;
                draw();
                return;
            }
        }
    });

    // Save/Copy Button logic (Remains the same)
    function performDownloadFallback() {
        const link = document.createElement('a');
        const filename = 'xaphoon_fingering_chart.png';
        link.download = `${filename}`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        alert('Download started (Image copy to clipboard failed).');
    }

    saveButton.addEventListener('click', () => {
        canvas.toBlob((blob) => {
            if (blob) {
                try {
                    if (navigator.clipboard && navigator.clipboard.write) {
                        const item = new ClipboardItem({ 'image/png': blob });
                        navigator.clipboard.write([item])
                            .then(() => {
                                console.log('Image successfully copied to clipboard!');
                                alert('Image copied to clipboard!');
                            })
                            .catch(err => {
                                performDownloadFallback();
                            });
                    } else {
                        performDownloadFallback();
                    }
                } catch (e) {
                    performDownloadFallback();
                }
            } else {
                console.error('Canvas failed to create blob.');
                performDownloadFallback();
            }
        }, 'image/png');
    });

    // --- Initial State (Reset for 9 holes) ---
    holeStates = new Array(NUM_FRONT_HOLES).fill(0); 

    // Re-applying the initial example to the first holes:
    //holeStates[0] = 0; 
    //holeStates[1] = 1; 
    //holeStates[2] = 2; 
    //holeStates[3] = 0; 
    //holeStates[4] = 0; // End of first group

    draw();
});
