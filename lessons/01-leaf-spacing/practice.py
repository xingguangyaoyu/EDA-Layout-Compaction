"""Layout Compaction · replace pass with your own code, then run this file."""
grid = [[0,2,4,3], [8,2,4,3], [16,1,4,5], [4,7,12,0]]

def bounds(rows):
    """Return [width, height], including the wire."""
    pass

def free_area(rows):
    """Subtract the area proxy from 240. Count zero height as one row."""
    pass

def legal(dx, dy, gap):
    """Check a non-wire pair using nonnegative edge separations."""
    pass

if __name__ == "__main__":
    assert bounds(grid) == [20, 6]
    assert bounds(grid[:-1]) == [20, 5]
    assert free_area(grid) == 184
    assert legal(1,0,1) and legal(1,1,2)
    assert not legal(0,0,1) and not legal(1,0,2)
    print("All checks passed.")
