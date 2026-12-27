# Lab 03 · Transcript / 双语逐字稿

**00:01** There are four units between these two cells.  
这两个单元之间相隔 4 个单位。

**00:04** Our rule asks for at least one. Can we reclaim three?  
规则要求至少保留 1 个单位，能省下 3 个吗？

**00:08** First, look straight down the gap.  
先沿着间隙向里看。

**00:10** Project both cells onto the vertical axis.  
把两个单元投影到纵轴上。

**00:14** Both shadows run from two to five. They overlap.  
两段投影都从 2 延伸到 5，彼此重叠。

**00:18** That means we need to check the horizontal gap.  
因此需要检查水平方向的间距。

**00:21** Subtract the right edge of A from the left edge of B.  
用 B 的左边界减去 A 的右边界。

**00:25** Eight minus four gives four. Now slide B to the left.  
8 减 4 得到 4。现在把 B 向左移动。

**00:30** Stop at five. One unit remains, exactly on the limit.  
停在 5，剩下 1 个单位，刚好满足规则。

**00:35** One more step makes the edges touch. That fails.  
再走一步，两边接触，检查失败。

**00:39** Push farther, and the rectangles overlap.  
继续向左，两个矩形发生重叠。

**00:43** Back up to five. The gap is legal again.  
退回到 5，间距重新合法。

**00:47** What if the required gap doubles?  
如果要求的最小间距翻倍呢？

**00:49** The same layout now fails. Move B right by one.  
同一布局现在违规了，把 B 向右移一格。

**00:53** Now lift B into a different row, directly above A.  
现在将 B 移到另一行，放在 A 的正上方。

**00:57** Their horizontal projections overlap, so measure vertically.  
它们的水平投影重叠，因此要检查垂直间距。

**01:02** Seven minus five gives two. That meets the new rule.  
7 减去 5 等于 2，满足新规则。

**01:06** Move diagonally apart. Both projections are now separated.  
沿斜向分开，两个轴上的投影都已分离。

**01:11** This simple rule skips the pair, even with a small diagonal gap.  
即使斜向间隔很小，这条简化规则也会跳过这一对。

**01:16** The wire still counts for bounds. We skip it in this cell check.  
导线仍参与包围盒计算，但不参与本次单元检查。

**01:20** Reset the gap to one and bring the row back.  
把最小间距恢复到 1，回到初始行。

**01:24** In the lab, try moving B and C as far left as allowed.  
在实验里，试着把 B 和 C 尽量向左移动。

**01:28** Five for B. Ten for C. Both gaps are one.  
B 的左边界在 5，C 在 10。两处间距均为 1。

**01:32** The cells span fourteen units. The wire still reaches sixteen.  
单元跨度为 14，导线仍延伸到 16。

**01:37** So the full box is sixteen units wide. Check every pair.  
所以完整包围盒宽 16。别忘了检查所有单元对。

**01:42** Each legal gap becomes a constraint for the next move.  
每一处合法间距，都会成为下一步移动的约束。

