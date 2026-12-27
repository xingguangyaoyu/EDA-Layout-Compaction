# Layout Compaction · 版图压缩 / Lab 02

**00:00** A circuit diagram tells us what connects to what.  
电路图告诉我们，哪些元件需要相连。

**00:04** On silicon, those connections need real space.  
到了硅片上，这些连接就需要实际的空间。

**00:08** Designers leave room for wires and for the gaps required by fabrication.  
设计师要预留布线空间，还要满足制造工艺要求的间距。

**00:13** After placement and routing, some gaps may be wider than necessary.  
布局布线完成后，有些间隙可能比实际需要的更宽。

**00:19** Can we fit the same circuit into a smaller region?  
能让同一个电路占用更小的区域吗？

**00:22** That's the goal of layout compaction.  
这就是版图压缩的目标。

**00:25** We move shapes closer while preserving connections and obeying design rules.  
我们让图形靠得更近，同时保持连接关系并满足设计规则。

**00:31** Here, the cells keep their size. Only the gaps shrink.  
这里，单元的尺寸保持不变，缩小的是它们之间的空隙。

**00:35** Let's start by measuring the original layout.  
先从测量原始版图开始。

**00:41** How much of this chip do we really need?  
这块芯片上，我们到底需要多大的空间？

**00:44** Let's fly down to a single row of leaf cells.  
把镜头拉近，观察一排叶单元。

**00:48** At this scale, we treat each cell as a fixed rectangle.  
在这个尺度上，每个单元都视作固定的矩形。

**00:52** Three cells. One wire. Four objects in all.  
三个单元，一根导线，共四个对象。

**00:57** Watch cell A rise out of the layout.  
观察单元 A 从版图中升起。

**01:00** Its lower left corner is at zero, two.  
它的左下角坐标是 (0, 2)。

**01:04** Its opposite corner is at four, five.  
右上角坐标是 (4, 5)。

**01:07** Four units wide, three high. That's twelve square units.  
宽 4，高 3，面积为 12 平方单位。

**01:12** Cell B has the same size. Cell C is taller.  
B 和 A 一样大，C 更高。

**01:17** Together, the cells cover forty-four square units.  
三个单元的总面积是 44 平方单位。

**01:21** The wire at row seven has zero geometric height.  
第 7 行的导线，几何高度为零。

**01:25** For area estimates, the solver counts it as one row.  
计算面积估值时，参考程序将它按一行计。

**01:29** Slide four guides inward until each touches an object.  
从四边向内移动辅助线，直到接触对象。

**01:34** The left edge stops at zero. The right stops at twenty.  
左边界停在 0，右边界停在 20。

**01:38** Cell C sets the bottom at one. The wire sets the top at seven.  
C 决定下界 1，导线决定上界 7。

**01:43** Remove the wire for a moment. The height drops to five.  
暂时移除导线，包围盒高度就降到 5。

**01:47** Restore it, and the box measures twenty by six.  
恢复导线后，包围盒宽 20，高 6。

**01:52** The chip itself measures twenty-four by ten.  
芯片本身的尺寸是 24 × 10。

**01:55** Add twelve for the wire. Our estimated footprint is fifty-six.  
导线按 12 计入，估算的占用面积为 56。

**02:00** Two hundred forty minus fifty-six leaves one hundred eighty-four.  
芯片面积 240 减去 56，估算空白面积为 184。

**02:05** In the lab, drag the wire up one row. Which number changes?  
在实验中把导线上移一行，哪个数会改变？

**02:10** The box grows taller. Chip whitespace stays the same.  
包围盒变高，芯片空白面积保持不变。

**02:15** Now follow the wire back toward the space between A and B.  
现在沿着导线，回到 A 和 B 之间的空隙。

**02:19** How much of this gap can we safely remove?  
这段空隙，最多可以安全地缩小多少？

