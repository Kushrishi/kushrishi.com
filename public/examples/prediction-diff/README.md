# Prediction Diff in the browser

[Open it](https://kushrishi.com/examples/prediction-diff) · [Source code](https://github.com/Kushrishi/prediction-diff/tree/main/web)

Built with `python web/build.py` from the Prediction Diff repository at release [v0.1.0](https://github.com/Kushrishi/prediction-diff/tree/v0.1.0) (the wheel is the one published on PyPI): the page, the
package wheel, the digits example from `examples/slice_finder` and the SciFact search
example (claim IDs and hit or miss outcomes only; SciFact is CC BY-NC 2.0) from
`docs/assets/search-example`. The page loads
Pyodide from jsDelivr, installs the wheel, and compares the files you choose inside
the browser; nothing is uploaded. MIT License; see LICENSE.txt.

## Changes on this site

`index.html` adds the site's fonts (served from `/fonts/`) and a one-line link
back to the site. The comparison code is unchanged.
