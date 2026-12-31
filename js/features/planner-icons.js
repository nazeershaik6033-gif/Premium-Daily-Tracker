// === PLANNER ICONS ===
// Line icons (from Lucide, ISC licence, like the ones in setup.js) for the Planner, and the sheet that swaps them.
// A swapped line icon or colour is saved in calculators.planner.icons under a key such as "line:rent" or "bill:<id>".
// A swapped emoji is saved on the item itself, so it changes everywhere the item is shown.
const PLN_ICS=[
  ["home","rent home house",_i("M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8","M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z")],
  ["cart","grocery cart shopping",_i("m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18","M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25",{c:[18,20,2]},{c:[8,20,2]})],
  ["food","food dining restaurant eat",_i("M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2","M7 2v20","M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7")],
  ["coffee","coffee tea cafe",_i("M10 2v2","M14 2v2","M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1","M6 2v2")],
  ["fuel","petrol diesel fuel transport",_i("M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0v-6.998a2 2 0 0 0-.59-1.42L18 5","M14 21V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v16","M2 21h13","M3 9h11")],
  ["car","car taxi cab",_i("M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2",{c:[7,17,2]},"M9 17h6",
    {c:[17,17,2]})],
  ["bike","bike cycle",_i("M12 17.5v-2.672a2 2 0 0 0-.586-1.414l-2.006-2.006a.5.5 0 0 1 .053-.754l3.116-2.337a.5.5 0 0 1 .716.123l1.113 1.67a2 2 0 0 0 1.664.89H17",{c:[16,5,1]},{c:[18.5,17.5,3.5]},{c:[5.5,17.5,3.5]})],
  ["bus","bus transport",_i("M8 6v6","M15 6v6","M2 12h19.6","M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2s-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3",{c:[7,18,2]},"M9 18h5",{c:[16,18,2]})],
  ["train","train metro",_i("M8 3.1V7a4 4 0 0 0 8 0V3.1","m9 15-1-1","m15 15 1-1","M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z","m8 19-2 3","m16 19 2 3")],
  ["plane","travel flight trip",_i(
    "M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2")],
  ["zap","electricity power bill",_i("M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z")],
  ["drop","water",_i("M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05",
    "M12.56 6.6A11 11 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97")],
  ["flame","gas cylinder",_i("M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4")],
  ["wifi","internet broadband wifi",_i("M12 20h.01","M2 8.82a15 15 0 0 1 20 0","M5 12.859a10 10 0 0 1 14 0","M8.5 16.429a5 5 0 0 1 7 0")],
  ["phone","phone mobile recharge",_i({r:[6,2,12,20,2]},"M12 18h.01")],
  ["tv","tv cable",_i("m17 2-5 5-5-5",{r:[2,7,20,15,2]})],
  ["film","movies subscription ott",_i("m12.296 3.464 3.02 3.956","M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z","M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z","m6.18 5.276 3.1 3.899")],
  ["music","music",_i("M21 16V3a1 1 0 0 0-1.28-.96l-10 2.917a1 1 0 0 0-.72.96V19",{c:[18,16,3]},{c:[6,19,3]})],
  ["game","games",_i({l:[6,11,10,11]},{l:[8,9,8,13]},{l:[15,12,15.01,12]},{l:[18,10,18.01,10]},
    "M17.32 5H6.68a4 4 0 0 0-3.978 3.59l-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5")],
  ["heart","health medical doctor",_i("M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5",
    "M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27")],
  ["pill","medicine pharmacy",_i("m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7","m8.5 8.5 7 7")],
  ["gym","gym fitness",_i("M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z","m2.5 21.5 1.4-1.4","m20.1 3.9 1.4-1.4",
    "M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z","m9.6 14.4 4.8-4.8")],
  ["shield","insurance",_i("M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z","m9 12 2 2 4-4")],
  ["school","school college fees",_i("M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z","M22 10v6","M6 12.5V16a6 3 0 0 0 12 0v-3.5")],
  ["book","books course",_i("M12 5v16","M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z")],
  ["baby","baby child kids",_i("M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5","M15 12h.01",
    "M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1","M9 12h.01")],
  ["paw","pet dog cat",_i({c:[11,4,2]},{c:[18,8,2]},{c:[20,16,2]},"M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045q-.64-2.065-2.7-2.705A3.5 3.5 0 0 1 5.5 10Z")],
  ["user","family person",_i("M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2",{c:[12,7,4]})],
  ["bag","shopping",_i("M16 10a4 4 0 0 1-8 0","M3.103 6.034h17.794","M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z")],
  ["shirt","clothes apparel",_i("M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23")],
  ["gift","gift birthday",_i("M12 7v14","M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8","M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5",{r:[3,7,18,4,1]})],
  ["party","party festival",_i("M10 2.015a3 3 0 0 1 .836 3.216","M14.53 8.849c0-.798.37-1.596 1.755-1.596 1.126 0 1.855-.515 1.855-1.684C18.153 2.948 20.6 2 22 2","M15 2h.01","M21 16h.01","M22 11.764a3 3 0 0 0-4.246.247",
    "M22 7h.01","M3.828 15.828 8.13 20.13","m5.46 11.462 7.001 7","M6 3h.01","M6.591 8.465a1 1 0 0 1 1.585-.249l7.595 7.454a1 1 0 0 1-.341 1.646l-12.134 4.68A1 1 0 0 1 2 20.713L6.54 8.579z")],
  ["sofa","furniture",_i("M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3","M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z","M4 18v2","M20 18v2","M12 4v9")],
  ["brush","maid cleaning repair",_i("m14.622 17.897-10.68-2.913",
    "M18.376 2.622a1 1 0 1 1 3.002 3.002L17.36 9.643a.5.5 0 0 0 0 .707l.944.944a2.41 2.41 0 0 1 0 3.408l-.944.944a.5.5 0 0 1-.707 0L8.354 7.348a.5.5 0 0 1 0-.707l.944-.944a2.41 2.41 0 0 1 3.408 0l.944.944a.5.5 0 0 0 .707 0z",
    "M9 8c-1.804 2.71-3.97 3.46-6.583 3.948a.507.507 0 0 0-.302.819l7.32 8.883a1 1 0 0 0 1.185.204C12.735 20.405 16 16.792 16 15")],
  ["tool","repair service",_i("M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z")],
  ["scissors","salon haircut",_i({c:[6,6,3]},"M8.12 8.12 12 12","M20 4 8.12 15.88",{c:[6,18,3]},"M14.8 14.8 20 20")],
  ["bank","bank loan emi",_i("M10 18v-7","M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z","M14 18v-7","M18 18v-7","M3 22h18","M6 18v-7")],
  ["card","credit card",_i({r:[2,5,20,14,2]},{l:[2,10,22,10]},"M6 14h2")],
  ["piggy","savings pot",_i(
    "M11 17h3v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-3a3.16 3.16 0 0 0 2-2h1a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1h-1a5 5 0 0 0-2-4V3a4 4 0 0 0-3.2 1.6l-.3.4H11a6 6 0 0 0-6 6v1a5 5 0 0 0 2 4v3a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1z","M16 10h.01",
    "M2 8v1a2 2 0 0 0 2 2h1")],
  ["trend","mutual fund sip invest",_i("M16 7h6v6","m22 7-8.5 8.5-5-5L2 17")],
  ["chart","invest stocks",_i("M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z","M21.21 15.89A10 10 0 1 1 8 2.83")],
  ["coins","gold money fd",_i("M13.744 17.736a6 6 0 1 1-7.48-7.48","M15 6h1v4","m6.134 14.768.866-.5 2 3.464",{c:[16,8,6]})],
  ["wallet","cash wallet",_i("M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1","M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4")],
  ["cash","income salary money",_i({r:[2,6,20,12,2]},{c:[12,12,2]},"M6 12h.01M18 12h.01")],
  ["briefcase","salary job work",_i("M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16",{r:[2,6,20,14,2]})],
  ["receipt","bill tax receipt",_i("M12 17V7","M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8",
    "M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z")],
  ["building","property office tax",_i("M10 12h4","M10 8h4","M14 21v-3a2 2 0 0 0-4 0v3","M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2","M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16")],
  ["repeat","recurring repeat",_i("m17 2 4 4-4 4","M3 11v-1a4 4 0 0 1 4-4h14","m7 22-4-4 4-4","M21 13v1a4 4 0 0 1-4 4H3")],
  ["target","goal",_i({c:[12,12,10]},{c:[12,12,6]},{c:[12,12,2]})],
  ["star","favourite star",_i(
    "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z")],
  ["cal","date plan",_i("M8 2v3","M16 2v3",{r:[3,3,18,18,2]},"M3 9h18","M8 13h.01","M12 13h.01","M16 13h.01","M8 17h.01","M12 17h.01","M16 17h.01")],
  ["tag","other tag",_i("M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z",{c:[7.5,7.5,.5]})],
  ["handshake","lending friend",_i("m11 17 2 2a1 1 0 1 0 3-3","m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4","m21 3 1 11h-2",
    "M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3","M3 4h8")],
  ["sliders","control settings",_i("M10 5H3","M12 19H3","M14 3v4","M16 17v4","M21 12h-9","M21 19h-5","M21 5h-7","M8 10v4","M8 12H3")],
  ["pulse","live health",_i("M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2")],
  ["doc","payslip paper document",_i("M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z","M14 2v5a1 1 0 0 0 1 1h5","M10 9H8","M16 13H8","M16 17H8")],
  ["board","dashboard board",_i({r:[3,3,7,9,1]},{r:[14,3,7,5,1]},{r:[14,12,7,9,1]},{r:[3,16,7,5,1]})],
  ["turn","turn refresh",_i("M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8","M21 3v5h-5")],
  ["history","history changes undo",_i("M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8","M3 3v5h5","M12 7v5l4 2")],
  ["bot","robot automation",_i("M12 8V4H8",{r:[4,8,16,12,2]},"M2 14h2","M20 14h2","M15 13v2","M9 13v2")],
  ["pause","pause stop",_i({r:[14,3,5,18,1]},{r:[5,3,5,18,1]})],
  ["flask","test try",_i("M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2","M6.453 15h11.094","M8.5 2h7")],
  ["copy","copy duplicate",_i({r:[8,8,14,14,2]},"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2")],
  ["skip","skip next",_i("M21 4v16","M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z")],
  ["check","done tick",_i("M20 6 9 17l-5-5")],
  ["bell","reminder alert",_i("M10.268 21a2 2 0 0 0 3.464 0","M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326")],
  ["bin","delete bin",_i("M10 11v6","M14 11v6","M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6","M3 6h18","M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2")],
  ["up","up arrow",_i("m5 12 7-7 7 7","M12 19V5")],
  ["table","table sheet",_i("M12 3v18",{r:[3,3,18,18,2]},"M3 9h18","M3 15h18")],
  ["pencil","edit write",_i("M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z","m15 5 4 4")]];
const PLN_IC=Object.fromEntries(PLN_ICS.map(([id,kw,I])=>[id,{kw,I}]));
const PLN_COLS=["mt","ac","lv","cr","co","gd"];
const PLN_COL_NM={mt:"Green",ac:"Blue",lv:"Purple",cr:"Pink",co:"Red",gd:"Amber"};
// The icon each budget line and each kind of entry starts with.
const PLN_DEF={rent:["home","ac"],propertytax:["building","lv"],utilities:["zap","gd"],groceries:["cart","mt"],transport:["fuel","ac"],medical:["heart","cr"],schoolfees:["school","lv"],insurance:["shield","mt"],
  maid:["brush","cr"],shopping:["bag","cr"],travel:["plane","ac"],dining:["food","co"],homeloan:["bank","lv"],carloan:["car","lv"],personalloan:["bank","lv"],otheremi:["bank","lv"],
  mf:["trend","mt"],stocks:["chart","mt"],fd:["coins","gd"],otherinvest:["coins","gd"],__other:["tag","ac"],
  "@sav":["piggy","mt"],"@income":["cash","mt"],"@emi":["bank","lv"],"@card":["card","ac"],"@bill":["receipt","gd"],"@sip":["trend","mt"],"@exp":["tag","ac"],"@rec":["repeat","lv"],"@acc":["wallet","ac"],"@goal":["target","lv"],"@led":["handshake","gd"],"@slip":["doc","ac"]};
const plnIcons=d=>(((d||{}).calculators||{}).planner||{}).icons||{};
// {ic} for a line icon or {em} for an emoji, plus the colour key. def = budget line id or "@kind".
function plnIconOf(d,key,em,def){
  const u=plnIcons(d)[key]||{},D=PLN_DEF[def]||PLN_DEF.__other,col=PLN_COLS.includes(u.col)?u.col:D[1];
  return u.ic&&PLN_IC[u.ic]?{ic:u.ic,col}:em?{em,col}:{ic:D[0],col};
}
function PlnIcon({v,size=40}){
  const s=Math.round(size*.5);
  return t("span",{"aria-hidden":"true",style:{width:size,height:size,borderRadius:Math.round(size*.3),background:c[v.col]+"26",color:c[v.col],display:"flex",alignItems:"center",justifyContent:"center",fontSize:s,lineHeight:1,flexShrink:0},
    children:v.em?v.em:t(PLN_IC[v.ic].I,{size:s})});
}
// The category that stands for a budget line: the linked one you spend on most.
function plnLineCat(d,lid){
  const bm=plBudMap(d),ids=ceAll().filter(x=>bm.lineOf[x.id]===lid).map(x=>x.id);if(ids.length<2)return ids[0]||null;
  const m={};for(const e of d.expenses||[])if(e.type==="expense")m[e.category]=(m[e.category]||0)+(e.amount||0);
  return ids.sort((a,b)=>(m[b]||0)-(m[a]||0))[0];
}
// Where a swapped emoji is written: {name, patch(emoji)}. null = this one can only change inside the Planner.
function plnIconTarget(d,key){
  const i=key.indexOf(":"),k=key.slice(0,i),id=key.slice(i+1);
  const put=(f,name)=>{const x=(d[f]||[]).find(y=>y.id===id);return x?{name,patch:em=>({[f]:d[f].map(y=>y.id===id?{...y,emoji:em}:y)})}:null};
  if(k==="rec")return put("recurring","Recurring");
  if(k==="bill")return put("bills","Bills");
  if(k==="pot")return put("savingsPots","Savings");
  if(k==="ue")return put("upcomingExpenses","Upcoming expenses");
  if(k==="acc")return put("accounts","Accounts");
  if(k==="goal")return put("goals","Goals");
  if(k==="inv")return put("investments","Investments");
  if(k==="line"||k==="cat"){const cid=k==="cat"?id:plnLineCat(d,id);if(!cid)return null;const name=`the ${co(cid).label} category`,cu=d.customExpenseCategories||[];
    if(cu.some(x=>x.id===cid))return{cid,name,patch:em=>({customExpenseCategories:cu.map(x=>x.id===cid?{...x,emoji:em}:x)})};
    const ov=d.categoryOverrides||{};return{cid,name,patch:em=>({categoryOverrides:{...ov,[cid]:{...(ov[cid]||{}),emoji:em}}})}}
  return null;
}
// persist() patch for a new icon. pick = {ic,col} or {em,col}; everywhere = also change it outside the Planner.
function plnIconPatch(d,key,pick,everywhere){
  const cals=d.calculators||{},P=cals.planner||{},T=pick&&pick.em&&everywhere?plnIconTarget(d,key):null;
  const icons={...(P.icons||{})};if(pick)icons[key]=pick;else delete icons[key];
  return{...(T?T.patch(pick.em):{}),calculators:{...cals,planner:{...P,icons}}};
}
// Emoji shown when nothing is typed, grouped the way people look for them.
const PLN_EMO=["home","bill","food","shopping","transport","travel","health","gym","money","invest","school","subscription","cloth"];
function PlnIconSheet({title,value,target,onPick,onReset,onClose}){
  const[tab,sTab]=useState(value.em?"emoji":"line"),[q,sQ]=useState(""),[ic,sIc]=useState(value.ic||null),[em,sEm]=useState(value.em||null),[col,sCol]=useState(value.col),[all,sAll]=useState(true);
  const L=q.trim().toLowerCase(),lines=PLN_ICS.filter(([id,kw])=>!L||(id+" "+kw).includes(L));
  const emos=useMemo(()=>{const src=L?suggestEmojis(L).concat(Object.entries(EMOJI_KMAP).filter(([k])=>k.includes(L)).flatMap(x=>x[1])):suggestEmojis(title).concat(PLN_EMO.flatMap(k=>EMOJI_KMAP[k]||[]));return[...new Set(src)].slice(0,96)},[L,title]);
  const sel=tab==="line"?(ic?{ic,col}:null):(em?{em,col}:null);
  const cell=(k,on,f,ch,lab)=>t("button",{key:k,onClick:f,"aria-label":lab,"aria-pressed":on,className:"act90 tr",style:{height:44,borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,
    background:on?c[col]+"30":c.sf2,border:`2px solid ${on?c[col]:"transparent"}`,color:on?c[col]:c.td},children:ch});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    o("div",{className:"f ia",style:{gap:12,marginBottom:14},
      children:[t(PlnIcon,{v:sel||value,size:52}),o("div",{className:"minw0",
      children:[t("div",{style:{fontSize:13,color:c.tm},children:"Choose an icon"}),t("div",{className:"tru",style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx},children:title})]})]}),
    t(PlnSeg,{v:tab,onPick:k=>{sTab(k);sQ("")},items:[["line","Line icons"],["emoji","Emoji"]]}),
    t("input",{value:q,onChange:e=>sQ(e.target.value),"aria-label":"Search icons",placeholder:tab==="line"?"Search: fuel, rent, gym…":"Search: food, travel, money…",style:{...savInp(),margin:"12px 0"}}),
    t("div",{className:"g",style:{gridTemplateColumns:"repeat(6,minmax(0,1fr))",gap:8,maxHeight:252,overflowY:"auto",paddingBottom:4},
      children:tab==="line"?lines.map(([id,kw,I])=>cell(id,ic===id,()=>sIc(id),t(I,{size:22}),"Icon "+id)):emos.map(e=>cell(e,em===e,()=>sEm(e),e,e))}),
    (tab==="line"?!lines.length:!emos.length)&&t("div",{style:{fontSize:13,color:c.tm,padding:"8px 0"},children:"No icon matches that word. Try another one."}),
    savLab("Colour"),t("div",{className:"f",style:{gap:12},children:PLN_COLS.map(k=>t("button",{key:k,onClick:()=>sCol(k),"aria-label":PLN_COL_NM[k],"aria-pressed":col===k,className:"act90 tr",
      style:{width:36,height:36,borderRadius:999,background:c[k],border:"none",boxShadow:col===k?`0 0 0 3px ${c.bg},0 0 0 5px ${c.tx}`:"none"}}))}),
    tab==="emoji"&&target?t("div",{style:{marginTop:14},children:t(TR,{label:"Change it across the app",subtitle:`Also used for ${target.name}`,active:all,onToggle:()=>sAll(v=>!v)})})
      :t("div",{style:{fontSize:13,color:c.tm,marginTop:14,lineHeight:1.45},children:tab==="line"?"Line icons show in the Planner. Pick an emoji to change it across the app.":"This icon shows in the Planner."}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Use the original",()=>{onReset();onClose()}),lnBtn("Use this icon",()=>{if(sel){onPick(sel,tab==="emoji"&&!!target&&all);onClose()}},true,sel?null:{opacity:.5})]})]})});
}
