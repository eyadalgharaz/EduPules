import pathlib
import sys

HERE = pathlib.Path(__file__).resolve()
TEAM2 = HERE.parents[3]
sys.path.insert(0, str(HERE.parents[1]))
sys.path.insert(0, str(TEAM2 / "INPUT/academic-provider"))
sys.path.insert(0, str(TEAM2 / "INPUT/auth-provider"))
