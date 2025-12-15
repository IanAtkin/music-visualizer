document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('fretboardCanvas');
    const ctx = canvas.getContext('2d');
    const chordNameInput = document.getElementById('chordNameInput');
    const saveButton = document.getElementById('saveButton');

    // --- Configuration ---
    const NUM_STRINGS = 4;
    const NUM_FRETS = 15; 
    const OPEN_TUNING = ['G', 'C', 'E', 'A']; 
    
    const WIDTH = 200; 
    // UPDATED: Height increased by 30 to accommodate taller headstock
    const HEIGHT = 780; 
    
    // UPDATED: Headstock height increased from 50 to 80 for spacing
    const HEADSTOCK_HEIGHT = 80; 
    const FRETBOARD_DRAWING_HEIGHT = 700;
    const TOTAL_FRETBOARD_HEIGHT = FRETBOARD_DRAWING_HEIGHT - HEADSTOCK_HEIGHT;
    
    const FRET_SPACING = TOTAL_FRETBOARD_HEIGHT / NUM_FRETS; 
    const STRING_SPACING = WIDTH / (NUM_STRINGS + 1);
    const DOT_RADIUS = 10;
    
    // FINGER MARKER STATES: 0: Off, 1: Blank Circle, 2: Circle + 1, 3: Circle + 2, 4: Circle + T
    const MARKER_CYCLE = 5; 
    
    // NEW CONFIGURATION: Positions updated for taller headstock (80px)
    const STATUS_LINE_Y = 66; // Fixed Y position for O/X/Blank text (80 - 35)
    const STATUS_CLICK_Y_MIN = STATUS_LINE_Y - 10; 
    const STATUS_CLICK_Y_MAX = STATUS_LINE_Y + 10;
    
    // --- State/Data Model ---
    
    let activeNotes = {}; 
    for (let s = 1; s <= NUM_STRINGS; s++) {
        for (let f = 0; f <= NUM_FRETS; f++) {
            activeNotes[`${s}-${f}`] = 0; 
        }
    }
    
    // NEW STATE: 0: Blank, 1: Open ('O'), 2: Muted ('X')
    let stringStatus = {
        1: 0, 2: 0, 3: 0, 4: 0 
    };
    const STATUS_CYCLE = 3;

    // --- Utility Functions ---
    
    function getGridPosition(x, y) {
        const stringIndex = Math.round(x / STRING_SPACING);
        let fretIndex = -1; 
        
        const FRET_0_CENTER_Y = HEADSTOCK_HEIGHT - (FRET_SPACING / 2); 
        const DOT_CLICK_MIN_Y = FRET_0_CENTER_Y - DOT_RADIUS;
        const DOT_CLICK_MAX_Y = FRET_0_CENTER_Y + DOT_RADIUS;

        if (y >= DOT_CLICK_MIN_Y && y <= DOT_CLICK_MAX_Y) {
            fretIndex = 1;
        }
        else if (y > HEADSTOCK_HEIGHT) {
            const yDistance = y - HEADSTOCK_HEIGHT;
            let rawFretIndex = yDistance / FRET_SPACING; 

            if (rawFretIndex % 1 === 0) { 
                rawFretIndex -= 0.0001;
            }

            fretIndex = Math.floor(rawFretIndex) + 1;
        }

        if (stringIndex < 1 || stringIndex > NUM_STRINGS) return null;
        if (fretIndex < 0 || fretIndex > NUM_FRETS) return null;
        
        return { string: stringIndex, fret: fretIndex };
    }

    /**
     * Draws the specific 4-pointed star shape requested, centered at (cx, cy).
     */
    function drawFourPointedStar(ctx, cx, cy, outerRadius, innerRadius) {
        const spikes = 4;
        let rot = Math.PI / 2 * 3; 
        let step = Math.PI / spikes; 

        ctx.beginPath();
        
        for (let i = 0; i < spikes; i++) {
            let xOut = cx + Math.cos(rot) * outerRadius;
            let yOut = cy + Math.sin(rot) * outerRadius;
            
            rot += step;
            let xIn = cx + Math.cos(rot) * innerRadius;
            let yIn = cy + Math.sin(rot) * innerRadius;
            
            if (i === 0) {
                ctx.moveTo(xOut, yOut);
            } else {
                ctx.lineTo(xOut, yOut);
            }
            ctx.lineTo(xIn, yIn);
            rot += step;
        }
        
        ctx.closePath();
        ctx.fill();
    }


    // --- Drawing Functions ---

    function drawFretboard() {
        // 1. GUARANTEE WHITE BACKGROUND
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        
        // 2. Reset styles for drawing the fretboard
        ctx.strokeStyle = 'black';
        ctx.fillStyle = 'black';
        ctx.lineWidth = 1;
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 3. Draw the Fret Lines (Horizontal)
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(STRING_SPACING, HEADSTOCK_HEIGHT);
        ctx.lineTo(WIDTH - STRING_SPACING, HEADSTOCK_HEIGHT);
        ctx.stroke();

        ctx.lineWidth = 1;
        for (let f = 1; f <= NUM_FRETS; f++) {
            const y = HEADSTOCK_HEIGHT + f * FRET_SPACING;
            ctx.beginPath();
            ctx.moveTo(STRING_SPACING, y);
            ctx.lineTo(WIDTH - STRING_SPACING, y);
            ctx.stroke();
        }
        
        // 4. Draw Fret Markings (4-Pointed Star Inlays)
        const MARKER_FRETS = [5, 7, 10, 12, 15]; 
        const STAR_OUTER_RADIUS = 9; 
        const STAR_INNER_RADIUS = 5; 

        ctx.fillStyle = '#666666'; 

        MARKER_FRETS.forEach(fretNum => {
            if (fretNum <= NUM_FRETS) {
                const y = HEADSTOCK_HEIGHT + fretNum * FRET_SPACING - (FRET_SPACING / 2);
                
                const markerCount = (fretNum === 12) ? 2 : 1; 
                const offset = STRING_SPACING / 1.01; 

                if (markerCount === 1) {
                    drawFourPointedStar(ctx, WIDTH / 2, y, STAR_OUTER_RADIUS, STAR_INNER_RADIUS);
                } else if (markerCount === 2) {
                    const x1 = WIDTH / 2 - offset;
                    const x2 = WIDTH / 2 + offset;
                    drawFourPointedStar(ctx, x1, y, STAR_OUTER_RADIUS, STAR_INNER_RADIUS);
                    drawFourPointedStar(ctx, x2, y, STAR_OUTER_RADIUS, STAR_INNER_RADIUS);
                }
            }
        });

        // 5. Draw the Strings (Vertical)
        ctx.lineWidth = 1.5;
        for (let s = 1; s <= NUM_STRINGS; s++) {
            const x = s * STRING_SPACING;
            ctx.beginPath();
            ctx.moveTo(x, HEADSTOCK_HEIGHT);
            ctx.lineTo(x, HEIGHT); 
            ctx.stroke();
        }

        // 6. Draw Fret Numbers (Left Side) - BLACK
        ctx.textAlign = 'right';
        ctx.font = '14px Arial';
        ctx.fillStyle = 'black'; 
        for (let f = 1; f <= NUM_FRETS; f++) {
            const y = HEADSTOCK_HEIGHT + f * FRET_SPACING - (FRET_SPACING / 2);
            ctx.fillText(f.toString(), STRING_SPACING / 2 + 5, y);
        }

        // 7. Draw Chord Heading (High and Black)
        ctx.font = '24px Arial';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'black'; 
        // Position adjusted based on new HEADSTOCK_HEIGHT=80
        ctx.fillText(chordNameInput.value/*.toUpperCase()*/, WIDTH / 2, 18); 

        // 8. Draw Open Note Names (G C E A)
        ctx.font = '14px Arial';
        ctx.fillStyle = 'gray'; 
        for (let s = 1; s <= NUM_STRINGS; s++) {
            const x = s * STRING_SPACING;
            // Position adjusted relative to the nut line
        ctx.fillText(OPEN_TUNING[s - 1], x, HEADSTOCK_HEIGHT - 35);
        }
        
        // 9. NEW: Draw String Status (O / X / Blank)
        ctx.font = '16px Arial';
        ctx.fillStyle = 'black'; 
        for (let s = 1; s <= NUM_STRINGS; s++) {
            const x = s * STRING_SPACING;
            let text = '';
            
            switch (stringStatus[s]) {
                case 1: text = 'O'; break;
                case 2: text = 'X'; break;
                case 0:
                default: text = ''; break;
            }
            
            // Uses the fixed STATUS_LINE_Y (45)
            ctx.fillText(text, x, STATUS_LINE_Y); 
        }
    }

    // drawNotes function (handles the 5 marker states)
    function drawNotes() {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '12px Arial';

        for (let s = 1; s <= NUM_STRINGS; s++) {
            for (let f = 0; f <= NUM_FRETS; f++) {
                const markerState = activeNotes[`${s}-${f}`];

                if (markerState !== 0) { 
                    let x = s * STRING_SPACING;
                    let y = (f === 0) 
                        ? HEADSTOCK_HEIGHT - (FRET_SPACING / 2)
                        : HEADSTOCK_HEIGHT + f * FRET_SPACING - (FRET_SPACING / 2);
                    
                    ctx.fillStyle = 'black'; 
                    ctx.beginPath();
                    ctx.arc(x, y, DOT_RADIUS, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = 'white'; 
                    let text = '';

                    switch (markerState) {
                        case 1: text = ''; break; 
                        case 2: text = '1'; break; 
                        case 3: text = '2'; break; 
                        case 4: text = 'T'; break; 
                    }
                    
                    if (text) {
                        ctx.fillText(text, x, y + 1); 
                    }
                }
            }
        }
    }

    function draw() {
        drawFretboard();
        drawNotes();
    }

    // --- Event Handlers ---
    
    canvas.addEventListener('click', (event) => {
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        // 1. Check for String Status Click (NEW LOGIC)
        if (y >= STATUS_CLICK_Y_MIN && y <= STATUS_CLICK_Y_MAX) {
            const stringIndex = Math.round(x / STRING_SPACING);
            
            if (stringIndex >= 1 && stringIndex <= NUM_STRINGS) {
                // Cycle string status: 0 (Blank) -> 1 (O) -> 2 (X) -> 0 (Blank)
                stringStatus[stringIndex] = (stringStatus[stringIndex] + 1) % STATUS_CYCLE;
                draw();
                return; 
            }
        }

        // 2. Check for Note Marker Click (OLD LOGIC)
        const position = getGridPosition(x, y);

        if (position) {
            const { string: s, fret: f } = position;
            const key = `${s}-${f}`;
            
            activeNotes[key] = (activeNotes[key] + 1) % MARKER_CYCLE;
            draw();
        }
    });

    chordNameInput.addEventListener('input', draw);
    
    /*
    saveButton.addEventListener('click', () => {
        const link = document.createElement('a');
        const filename = chordNameInput.value.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase() || 'ukulele_chord';
        link.download = `${filename}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    });
    */

    saveButton.addEventListener('click', () => {
        // Step 1: Convert the canvas to a Blob (image file object)
        canvas.toBlob((blob) => {
            if (blob) {
                // Step 2: Write the Blob to the clipboard using the modern Clipboard API
                try {
                    // Check if the Clipboard API is available and permission is granted
                    if (navigator.clipboard && navigator.clipboard.write) {
                        const item = new ClipboardItem({ 'image/png': blob });
                        navigator.clipboard.write([item])
                            .then(() => {
                                console.log('Image successfully copied to clipboard!');
                                alert('Image copied to clipboard!');
                            })
                            .catch(err => {
                                console.error('Failed to copy image to clipboard:', err);
                                
                                // Fallback to download if copy fails
                                console.log('Falling back to PNG download...');
                                performDownloadFallback();
                            });
                    } else {
                         // Fallback if the necessary API is missing (e.g., older browser)
                        console.warn('Clipboard API not fully supported. Performing PNG download.');
                        performDownloadFallback();
                    }
                } catch (e) {
                    console.error('Error during clipboard attempt:', e);
                    performDownloadFallback();
                }
            } else {
                console.error('Canvas failed to create blob.');
                performDownloadFallback();
            }
        }, 'image/png');
    });

    // Helper function for the existing PNG download functionality
    function performDownloadFallback() {
        const link = document.createElement('a');
        const filename = chordNameInput.value.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase() || 'ukulele_chord';
        link.download = `${filename}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    }

    // --- Initial Draw ---
    activeNotes['1-1'] = 2; 
    activeNotes['2-2'] = 3; 
    //activeNotes['3-3'] = 4; 
    activeNotes['4-2'] = 4; 
    
    stringStatus[1] = 0;
    stringStatus[2] = 0;
    stringStatus[3] = 1;
    stringStatus[4] = 0;
    
    draw(); 
});
