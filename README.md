# loteria-navidad

Unofficial checker for the Spanish Christmas lottery, live at
<https://philipsens.github.io/loteria-navidad/>.

Static page, no build step. Results come from
[NumerosLoteriaNavidad](https://github.com/pclemente/NumerosLoteriaNavidad);
saved numbers stay in your browser's local storage. A share link carries the
numbers and amounts in its URL fragment.

```sh
npm test    # prize logic
npm start   # http://localhost:8000
```
