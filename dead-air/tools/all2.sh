cd /tmp/claude-0/s/714890770081/scratchpad/tools
L=../bins; for g in "ren goro iwao punk" "velvet hakuun boxer youth" "kaoru producer karate salary" "natsuki aero office aloha"; do (for n in $g; do python3 cast.py $n && python3 ship.py $n; done > $L/b_${g%% *}.log 2>&1) & done; wait; cat $L/b_ren.log $L/b_velvet.log $L/b_kaoru.log $L/b_natsuki.log | grep -iE "error|line|KB"
