export const LEVELS=["Servo","Recruta","Guerreiro","Capitão","Comandante","General","Vizir","Faraó"].map((name,i)=>({
  label:(i+1)+" · "+name, value:i+1, disponivel:true,
  description:["Escolhe uma jogada ao acaso.","Prioriza gastar energia.","Busca Poder imediato.","Compara o placar das vias.","Combina habilidades e movimentação.","Testa sequências antes de jogar.","Projeta a rodada seguinte.","Compara várias respostas possíveis."][i]
}));
export const STYLES={equilibrado:"Equilibrado",agressivo:"Agressivo",controle:"Controle",combo:"Combinações"};
export const limits=[0,50,50,50,150,150,300,600,1200];
