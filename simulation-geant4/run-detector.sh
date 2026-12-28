#!/bin/bash
f=out/$(echo "$*"|tr ' ' '_').txt; [ -s "$f" ] && exit; ./build/zero $* 2>/dev/null | grep '^[@=]' > $f.tmp && mv $f.tmp $f
