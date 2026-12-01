<?php
declare(strict_types=1);

function color_tag_from_hex(string $hex): string
{
    if (!preg_match('/^[a-f0-9]{6}$/i', $hex)) {
        throw new InvalidArgumentException('color must be a six digit hex value');
    }

    $red = hexdec(substr($hex, 0, 2)) / 255.0;
    $green = hexdec(substr($hex, 2, 2)) / 255.0;
    $blue = hexdec(substr($hex, 4, 2)) / 255.0;
    $maximum = max($red, $green, $blue);
    $minimum = min($red, $green, $blue);
    $delta = $maximum - $minimum;
    $lightness = ($maximum + $minimum) / 2;
    $saturation = $delta === 0.0 ? 0.0 : $delta / (1 - abs((2 * $lightness) - 1));

    if ($delta === 0.0) {
        $hue = 0.0;
    } elseif ($maximum === $red) {
        $hue = 60 * fmod(($green - $blue) / $delta, 6);
    } elseif ($maximum === $green) {
        $hue = 60 * ((($blue - $red) / $delta) + 2);
    } else {
        $hue = 60 * ((($red - $green) / $delta) + 4);
    }

    if ($hue < 0) {
        $hue += 360;
    }

    if ($lightness <= 0.245 && ($saturation <= 0.16 || ($hue >= 220 && $hue < 290))) {
        return 'black';
    }
    if ($lightness >= 0.87 && $saturation <= 0.30) {
        return 'white';
    }
    if ($saturation <= 0.16) {
        return 'gray';
    }
    if ($hue >= 15 && $hue < 45 && $lightness <= 0.48) {
        return 'brown';
    }
    if ($hue < 15 || $hue >= 345) {
        return 'red';
    }
    if ($hue < 45) {
        return 'orange';
    }
    if ($hue < 70) {
        return 'yellow';
    }
    if ($hue < 165) {
        return 'green';
    }
    if ($hue < 255) {
        return 'blue';
    }
    if ($hue < 290) {
        return 'purple';
    }
    return 'pink';
}

function palette_color_tags(array $colors): array
{
    $tags = [];
    foreach ($colors as $color) {
        $tags[] = color_tag_from_hex($color);
    }
    return array_values(array_unique($tags));
}
