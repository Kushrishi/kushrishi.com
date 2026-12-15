# Prediction Diff in the browser

[Open it](https://kushrishi.com/examples/prediction-diff) · [Source code](https://github.com/Kushrishi/prediction-diff/tree/main/web)

Built with `python web/build.py` from the Prediction Diff repository at commit [5ae10c3](https://github.com/Kushrishi/prediction-diff/tree/5ae10c3cfe69613380c8070f7c386ac3fd018257): the page, the
package wheel, the digits example from `examples/slice_finder` and the SciFact search
example (claim IDs and hit or miss outcomes only; SciFact is CC BY-NC 2.0) from
`docs/assets/search-example`. The page loads
Pyodide from jsDelivr, installs the wheel, and compares the files you choose inside
the browser; nothing is uploaded. MIT License; see LICENSE.txt.

## Changes on this site

`index.html` adds the site's fonts (served from `/fonts/`) and a one-line link
back to the site. The comparison code is unchanged.
