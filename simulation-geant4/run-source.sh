#!/bin/bash
f=fld/$1_${2/:/-}.txt; [ -s "$f" ] && exit; ./build/field $* 2>/dev/null | grep '^[@=]' > $f.tmp && mv $f.tmp $f
