//! Deterministic favicon generation.
//!
//! Each property is represented by a two-letter monogram drawn on a silver
//! rounded square. The output is a BMP-based `.ico` file with 16, 32, 48, and
//! 64 pixel frames, so no external image tooling or dependencies are needed.
//!
//! The renderer contains no timestamps, randomness, or environment-specific
//! data. Rendering the same mark twice produces identical bytes.

use alloc::format;
use alloc::vec;
use alloc::vec::Vec;

use crate::error::{Error, Result};

const FRAME_SIZES: [usize; 4] = [16, 32, 48, 64];
const TOP: [u8; 3] = [198, 207, 219];
const BOTTOM: [u8; 3] = [164, 177, 195];
const INK: [u8; 3] = [10, 11, 14];

struct Frame {
    size: usize,
    pixels: Vec<u8>,
}

/// Render a two-letter mark as a deterministic `.ico` file.
pub fn render_favicon(mark: &str) -> Result<Vec<u8>> {
    let bytes = mark.as_bytes();
    if bytes.len() != 2 || !bytes.iter().all(u8::is_ascii_uppercase) {
        return Err(Error::new(format!(
            "favicon mark {mark:?} must be exactly two uppercase ASCII letters"
        )));
    }

    let glyphs = [glyph(bytes[0])?, glyph(bytes[1])?];
    let frames: Vec<Frame> = FRAME_SIZES
        .iter()
        .map(|&size| render_frame(size, &glyphs))
        .collect();

    Ok(encode_ico(&frames))
}

fn glyph(character: u8) -> Result<[u8; 7]> {
    let rows = match character {
        b'B' => [
            0b11110, 0b10001, 0b10001, 0b11110, 0b10001, 0b10001, 0b11110,
        ],
        b'D' => [
            0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b11110,
        ],
        b'G' => [
            0b01110, 0b10001, 0b10000, 0b10111, 0b10001, 0b10001, 0b01110,
        ],
        b'L' => [
            0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111,
        ],
        b'O' => [
            0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110,
        ],
        b'S' => [
            0b01111, 0b10000, 0b10000, 0b01110, 0b00001, 0b00001, 0b11110,
        ],
        b'V' => [
            0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100,
        ],
        other => {
            return Err(Error::new(format!(
                "favicon mark contains unsupported character {:?}",
                other as char
            )))
        }
    };

    Ok(rows)
}

fn render_frame(size: usize, glyphs: &[[u8; 7]; 2]) -> Frame {
    let mut pixels = vec![0u8; size * size * 4];
    let radius = (size as f32 * 0.22).max(1.0);

    for y in 0..size {
        for x in 0..size {
            let coverage = rounded_coverage(x, y, size, radius);
            if coverage > 0 {
                let [red, green, blue] = gradient(y, size);
                let index = (y * size + x) * 4;
                pixels[index] = red;
                pixels[index + 1] = green;
                pixels[index + 2] = blue;
                pixels[index + 3] = coverage;
            }
        }
    }

    let available = size.saturating_sub(2);
    let scale = core::cmp::min(available / 11, available / 7).max(1);
    let text_width = 11 * scale;
    let text_height = 7 * scale;
    let left = (size - text_width) / 2;
    let top = (size - text_height) / 2;

    for (glyph_index, glyph) in glyphs.iter().enumerate() {
        let glyph_left = left + glyph_index * 6 * scale;
        for (row, bits) in glyph.iter().enumerate() {
            for column in 0..5 {
                if bits & (1 << (4 - column)) == 0 {
                    continue;
                }
                for dy in 0..scale {
                    for dx in 0..scale {
                        let x = glyph_left + column * scale + dx;
                        let y = top + row * scale + dy;
                        if x >= size || y >= size {
                            continue;
                        }
                        let index = (y * size + x) * 4;
                        pixels[index] = INK[0];
                        pixels[index + 1] = INK[1];
                        pixels[index + 2] = INK[2];
                        pixels[index + 3] = 255;
                    }
                }
            }
        }
    }

    Frame { size, pixels }
}

fn gradient(y: usize, size: usize) -> [u8; 3] {
    let amount = if size <= 1 { 0 } else { (y * 255) / (size - 1) };

    [
        mix(TOP[0], BOTTOM[0], amount),
        mix(TOP[1], BOTTOM[1], amount),
        mix(TOP[2], BOTTOM[2], amount),
    ]
}

fn mix(from: u8, to: u8, amount: usize) -> u8 {
    let from = i32::from(from);
    let to = i32::from(to);
    let amount = amount as i32;
    (from + (to - from) * amount / 255) as u8
}

fn rounded_coverage(x: usize, y: usize, size: usize, radius: f32) -> u8 {
    let mut hits = 0u32;
    for sample_y in 0..4 {
        for sample_x in 0..4 {
            let px = x as f32 + (sample_x as f32 + 0.5) / 4.0;
            let py = y as f32 + (sample_y as f32 + 0.5) / 4.0;
            if inside_rounded(px, py, size as f32, radius) {
                hits += 1;
            }
        }
    }

    ((hits * 255) / 16) as u8
}

fn inside_rounded(px: f32, py: f32, size: f32, radius: f32) -> bool {
    if px < 0.0 || py < 0.0 || px >= size || py >= size {
        return false;
    }

    let center_x = if px < radius {
        radius
    } else if px > size - radius {
        size - radius
    } else {
        px
    };
    let center_y = if py < radius {
        radius
    } else if py > size - radius {
        size - radius
    } else {
        py
    };

    let dx = px - center_x;
    let dy = py - center_y;

    dx * dx + dy * dy <= radius * radius
}

fn encode_ico(frames: &[Frame]) -> Vec<u8> {
    let header_size = 6 + 16 * frames.len();
    let images: Vec<Vec<u8>> = frames.iter().map(encode_bmp).collect();
    let total_image_size: usize = images.iter().map(Vec::len).sum();
    let mut output = Vec::with_capacity(header_size + total_image_size);

    output.extend_from_slice(&0u16.to_le_bytes());
    output.extend_from_slice(&1u16.to_le_bytes());
    output.extend_from_slice(&(frames.len() as u16).to_le_bytes());

    let mut offset = header_size;
    for (frame, image) in frames.iter().zip(&images) {
        output.push(frame.size as u8);
        output.push(frame.size as u8);
        output.push(0);
        output.push(0);
        output.extend_from_slice(&1u16.to_le_bytes());
        output.extend_from_slice(&32u16.to_le_bytes());
        output.extend_from_slice(&(image.len() as u32).to_le_bytes());
        output.extend_from_slice(&(offset as u32).to_le_bytes());
        offset += image.len();
    }

    for image in images {
        output.extend_from_slice(&image);
    }

    output
}

fn encode_bmp(frame: &Frame) -> Vec<u8> {
    let size = frame.size;
    let xor_size = size * size * 4;
    let mask_row_size = size.div_ceil(32) * 4;
    let mask_size = mask_row_size * size;
    let image_size = xor_size + mask_size;

    let mut output = Vec::with_capacity(40 + image_size);
    output.extend_from_slice(&40u32.to_le_bytes());
    output.extend_from_slice(&(size as i32).to_le_bytes());
    output.extend_from_slice(&((size as i32) * 2).to_le_bytes());
    output.extend_from_slice(&1u16.to_le_bytes());
    output.extend_from_slice(&32u16.to_le_bytes());
    output.extend_from_slice(&0u32.to_le_bytes());
    output.extend_from_slice(&(image_size as u32).to_le_bytes());
    output.extend_from_slice(&0i32.to_le_bytes());
    output.extend_from_slice(&0i32.to_le_bytes());
    output.extend_from_slice(&0u32.to_le_bytes());
    output.extend_from_slice(&0u32.to_le_bytes());

    for y in (0..size).rev() {
        for x in 0..size {
            let index = (y * size + x) * 4;
            output.push(frame.pixels[index + 2]);
            output.push(frame.pixels[index + 1]);
            output.push(frame.pixels[index]);
            output.push(frame.pixels[index + 3]);
        }
    }

    for y in (0..size).rev() {
        let mut row = vec![0u8; mask_row_size];
        for x in 0..size {
            if frame.pixels[(y * size + x) * 4 + 3] == 0 {
                row[x / 8] |= 1 << (7 - (x % 8));
            }
        }
        output.extend_from_slice(&row);
    }

    output
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rendering_is_deterministic_and_mark_specific() {
        let first = render_favicon("GO").unwrap();
        let second = render_favicon("GO").unwrap();
        assert_eq!(first, second);
        assert_ne!(first, render_favicon("LV").unwrap());
    }

    #[test]
    fn ico_contains_expected_frames() {
        let bytes = render_favicon("SD").unwrap();
        assert_eq!(&bytes[0..4], &[0, 0, 1, 0]);
        assert_eq!(u16::from_le_bytes([bytes[4], bytes[5]]), 4);

        let mut widths = Vec::new();
        for index in 0..4 {
            let entry = 6 + index * 16;
            widths.push(bytes[entry]);
            let length = u32::from_le_bytes([
                bytes[entry + 8],
                bytes[entry + 9],
                bytes[entry + 10],
                bytes[entry + 11],
            ]) as usize;
            let offset = u32::from_le_bytes([
                bytes[entry + 12],
                bytes[entry + 13],
                bytes[entry + 14],
                bytes[entry + 15],
            ]) as usize;
            assert!(offset + length <= bytes.len());
        }
        assert_eq!(widths, vec![16, 32, 48, 64]);
    }

    #[test]
    fn rejects_invalid_marks() {
        assert!(render_favicon("L").is_err());
        assert!(render_favicon("lv").is_err());
        assert!(render_favicon("L1").is_err());
        assert!(render_favicon("XY").is_err());
    }
}
