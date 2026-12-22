// Event icons, picked by words in the title. Navy outline, amber accent.
window.eventIcon = (() => {
  const I = {
    ornament: '<circle class="a" cx="12" cy="14" r="7"/><path d="M10 7V4.500h4V7M5.500 12.500q3 3 6.500 0t6.500 0"/>',
    mask: '<path class="a" d="M2.500 9q4.500-3 9.500 0 5-3 9.500 0-.5 7-5 7-3 0-4.500-3-1.500 3-4.500 3-4.500 0-5-7Z"/><path d="M7 11.500h1.500M15.500 11.500H17"/>',
    slime: '<path class="a" d="M4 10a8 6 0 0 1 16 0v7q0 2-1.700 2T16.500 17v-1q0-1.500-1.500-1.500T13.500 16v3.500q0 2-1.500 2t-1.500-2V17q0-1.500-1.500-1.500T7.500 17q0 2-1.750 2T4 17Z"/><path d="M9 10h.01M15 10h.01"/>',
    medal: '<path d="m8 3 4 7 4-7"/><circle class="a" cx="12" cy="15" r="6"/><path d="M12 12.500v5"/>',
    paw: '<path class="a" d="M12 12q4 0 5 4.500 0 3.500-5 2.500-5 1-5-2.500Q8 12 12 12Z"/><circle class="a" cx="5" cy="11" r="1.700"/><circle class="a" cx="9" cy="6.500" r="1.900"/><circle class="a" cx="15" cy="6.500" r="1.900"/><circle class="a" cx="19" cy="11" r="1.700"/>',
    bunny: '<path class="a" d="M9.500 11.500Q5.500 3 8.200 2.500T11.500 10.500M12.500 10.500Q13 2 15.800 2.500T14.500 11.500"/><circle class="a" cx="12" cy="15.500" r="6"/><path d="M9.800 14.500h.01M14.200 14.500h.01M11.200 17h1.600L12 17.800Z"/>',
    ginger: '<path class="a" d="M12 2.500a3.500 3.500 0 0 1 2.500 6H19a2 2 0 0 1 0 4h-3.500l2 6a2 2 0 0 1-3.800 1.200L12 16l-1.700 3.700a2 2 0 0 1-3.800-1.200l2-6H5a2 2 0 0 1 0-4h4.500a3.500 3.500 0 0 1 2.500-6Z"/><path d="M12 11h.01M12 13.500h.01"/>',
    bingo: '<rect x="3.500" y="3.500" width="17" height="17" rx="2.500"/><path d="M9.200 3.500v17M14.800 3.500v17M3.500 9.200h17M3.500 14.800h17"/><circle class="a" cx="12" cy="12" r="1.700"/>',
    pie: '<path class="a" d="M3.500 11a8.500 6 0 0 1 17 0Z"/><path d="M2.500 11h19M4.500 11.500l2 7h11l2-7M9 8.500l.5-1.500M12 8V6.500M15 8.500 14.500 7"/>',
    fire: '<path class="a" d="M12 2.500q5.500 5 5.500 9.500a5.500 5.500 0 0 1-11 0q0-2.500 2-4.500 1 2 2 2 1.500-3 1.500-7Z"/><path d="m4.500 21 15-3M4.500 18l15 3"/>',
    search: '<circle class="a" cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/>',
    snowman: '<circle class="a" cx="12" cy="16" r="5.500"/><circle cx="12" cy="7" r="3.800"/><path d="M10.800 6.500h.01M13.200 6.500h.01M12 14.500h.01M12 17.500h.01M6.700 14 3.500 11.500M17.300 14l3.200-2.500"/>',
    cap: '<path class="a" d="m12 4 10 5-10 5L2 9Z"/><path d="M6 11.500V16q6 4 12 0v-4.500M22 9v5.500"/>',
    heart: '<path class="a" d="M12 20Q3.500 14.500 3.500 9a4.500 4.500 0 0 1 8.500-2 4.500 4.500 0 0 1 8.500 2q0 5.500-8.500 11Z"/>',
    flake: '<path d="M12 2.500v19M3.800 7.200l16.400 9.600M20.200 7.200 3.800 16.800M9.500 4 12 6.500 14.500 4M9.500 20l2.500-2.500 2.500 2.500"/><circle class="a" cx="12" cy="12" r="2"/>'
  };
  const RULES = [[/decorat.*contest|ornament/i,"ornament"],[/mafia|gotcha|mask/i,"mask"],[/slime/i,"slime"],[/olympic|trivia|tournament/i,"medal"],[/bunn|rabbit/i,"bunny"],[/pupp|dog|paw|petting/i,"paw"],[/ginger|cookie|bak/i,"ginger"],[/bingo/i,"bingo"],[/\bpie/i,"pie"],[/fire|s.?more/i,"fire"],[/scavenger|hunt/i,"search"],[/fest|snow/i,"snowman"],[/soph|learn|study|exam/i,"cap"],[/wellness|health|yoga|care/i,"heart"]];
  return title => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[(RULES.find(r => r[0].test(title)) || [0, "flake"])[1]]}</svg>`;
})();
