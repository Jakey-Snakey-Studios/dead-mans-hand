#!/bin/bash
# Cuts Dead Man's Hand sound effects from Jacob's Sonniss library (Game Assets/Audio).
# Usage: cut_sfx.sh <Game Assets/Audio dir> <out dir>
set -e
A="$1"; O="$2"; T=$(mktemp -d); mkdir -p "$O"
DE="$A/Weapons/Pole Position - Desert Eagle .44/Desert Eagle - FIRING - Take 1 - 4m Left - CSS5.wav"
DEF="$A/Weapons/Pole Position - Desert Eagle .44/Desert Eagle - FIRING - Take 2 - 65m Right - H3VR .wav"
SVD="$A/Weapons/Dramatic Cat - SVD Dragunov/GUNRif_SVD Dragunov 7.62×54R SOURCE Single Shots 30m Front MikroUsi_DRCA_DRAG_AB.wav"
LYF="$A/Weapons/Pole Position - Lynx 50 Cal Sniper Rifle/Lynx 50 - FIRING - Take 1 - 65m Behind - ORTF - CM3.wav"
SP="$A/Weapons/Pole Position - Franchi SPAS-12 Combat Shotgun/SPAS-12 - FIRING - Pump Action - Take 1 - 20m In Front - AB - MKH8020.wav"
SG="$A/Weapons/Dramatic Cat - Saiga-12/GUNShotg_Saiga 12 Cal.12 SOURCE Single Shots 1m Side MKH8040_DRCA_SG12_MONO.wav"
MAG="$A/Weapons/Pole Position - Desert Eagle .44/Desert Eagle - VAR SFX - Magazine In and Out - Take 3 - MKH8060.wav"
PUMP="$A/Weapons/Pole Position - Franchi SPAS-12 Combat Shotgun/SPAS-12 - VAR SFX - Pump Action Fast - Close - MS - MKH418s.wav"
SHELL="$A/Weapons/Pole Position - Lynx 50 Cal Sniper Rifle/Lynx 50 - VAR SFX - Shell Ejections - Take 2 - CO100k.wav"
GATE="$A/Horror/Jake Fielding - Squeaky Gates/DOORGate_Wooden Metal Hinge Creaks_Jake Fielding_Squeaky Gates.wav"
DOG="$A/Creatures and Kids/344 Audio - Dog Vocalisations Vol. 1/ANMLDog_Dog Barks, Multiple, Indoors, Perspective,_344 Audio_Dog Vocalisations_02.wav"
SNORT="$A/Creatures and Kids/UberDuo - Horsin’ Around – Character Play Set/ANMLHors_Horse, Quarter Horse, Mare, Snort_Uberduo_HORS_Stereo-001.wav"
SNORT2="$A/Creatures and Kids/UberDuo - Horsin’ Around – Character Play Set/ANMLHors_Horse, Quarter Horse, Mare, Snort_Uberduo_HORS_Mono-002.wav"
BIRDS="$A/Nature/Justsoundeffects - Forest Ambiences/AMBForst_Spring Noon Deciduous Forest Gentle Wind Leaves Rustling Blackbird Raven in Background_JSE_FA.wav"
CLK="$A/Mechanical and Steampunk/BluezoneCorp - Tiny Gears - Small Mechanism/Bluezone_BC0301_tiny_gears_small_mechanism_click_complex_011.wav"
LEV="$A/Mechanical and Steampunk/BluezoneCorp - Industrial Lever Switch/Bluezone_BC0302_industrial_lever_switch_small_003.wav"
# cut <name> <src> <start> <dur> <channels> [extra filter] [fade out] -> peak-normalised to -1 dBFS
cut(){ local fo=${7:-0.25}; local st=$(python3 -c "print(max(0,$4-$fo))")
  ffmpeg -v error -y -ss $3 -t $4 -i "$2" -af "afade=t=in:d=0.003,afade=t=out:st=$st:d=$fo${6:+,$6}" -ac $5 -ar 44100 "$T/$1.wav"
  local m=$(ffmpeg -i "$T/$1.wav" -af volumedetect -f null - 2>&1 | grep -oE 'max_volume: [-0-9.]+' | awk '{print $2}')
  ffmpeg -v error -y -i "$T/$1.wav" -af "volume=$(python3 -c "print(-1-($m))")dB" -b:a ${8:-96k} "$O/$1.mp3"; }
n=1; for s in 0.006 10.005 20.005 30.005; do cut rev_close$n "$DE" $s 1.4 1 "" 0.5; n=$((n+1)); done
n=1; for s in 0.2 10.2 20.201; do cut rev_far$n "$DEF" $s 4.5 2 "" 2.0; n=$((n+1)); done
n=1; for s in 0.338 5.335 10.334; do cut rifle_close$n "$SVD" $s 2.2 1 "" 0.9; n=$((n+1)); done
n=1; for s in 9.184 18.185; do cut rifle_far$n "$LYF" $s 5.5 2 "" 2.5; n=$((n+1)); done
n=1; for s in 0.176 7.912 15.732; do cut shot_close$n "$SP" $s 2.6 1 "" 0.8; n=$((n+1)); done
n=1; for s in 0.343 5.347; do cut shot_punch$n "$SG" $s 0.9 1 "" 0.5; n=$((n+1)); done
cut cock1 "$MAG" 1.347 0.45 1 "" 0.15; cut cock2 "$MAG" 6.788 0.45 1 "" 0.15; cut cyl "$MAG" 12.907 0.6 1 "" 0.15
cut pump1 "$PUMP" 0.247 0.75 1 "" 0.15; cut pump2 "$PUMP" 4.221 0.75 1 "" 0.15
cut shells1 "$SHELL" 2.481 1.6 1 "" 0.5; cut shells2 "$SHELL" 9.48 1.6 1 "" 0.5
cut creak1 "$GATE" 0.477 3.2 1 "" 0.6; cut creak2 "$GATE" 9.931 1.6 1 "" 0.4; cut creak3 "$GATE" 13.847 1.3 1 "" 0.4
cut dogs "$DOG" 0.2 5.7 1 "highpass=f=300,lowpass=f=2200,aecho=0.8:0.6:180|420:0.35|0.2" 1.0
cut snort1 "$SNORT" 0 0.95 1 "" 0.2; cut snort2 "$SNORT2" 0 0.75 1 "" 0.2
cut birds "$BIRDS" 20 24 1 "highpass=f=400,lowpass=f=6500" 2.0 64k
cut wind "$BIRDS" 60 30 1 "highpass=f=380,lowpass=f=6000" 2.0 64k   # dry wind bed: no low rumble (the old bed read as ocean surf)
cut click1 "$CLK" 0 0.25 1 "" 0.05; cut click2 "$LEV" 0 0.375 1 "" 0.1
rm -rf "$T"
# 0.3.0: bullet whiz (airy whoosh sped up) and metal hits, run separately:
#  whiz1: Rescopic Distinct Whooshes "Airy-Whoosh Wind Gust 11" 0.45 s +0.8 s, asetrate x2.1, highpass 900
#  whiz2: same file 1.5 s +0.8 s, asetrate x2.5, highpass 1200
#  metal1/metal2: Pole Position Metal Hit Sweeteners "Iron - Thick - HIT - Hammer" at 0.0 s and 3.59 s, highpass 400
