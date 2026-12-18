export type FieldType = "text" | "textarea" | "document" | "money" | "date" | "integer";

export interface TemplateField {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  /** Explicação usada também pela IA para extrair o campo do texto livre. */
  hint?: string;
  default?: string;
}

export interface Clause {
  title: string;
  text: string;
}

export interface ContractTemplate {
  id: string;
  name: string;
  description: string;
  title: string;
  fields: TemplateField[];
  /** Parágrafo de qualificação das partes. Aceita {{campo}}. */
  preamble: string;
  clauses: Clause[];
  signatures: { label: string; nameField: string }[];
}

const foroEData: TemplateField[] = [
  { key: "cidade_foro", label: "Cidade do foro", type: "text", required: true, placeholder: "Fortaleza/CE" },
  { key: "data_assinatura", label: "Data da assinatura", type: "date", required: true },
];

export const TEMPLATES: ContractTemplate[] = [
  {
    id: "locacao-residencial",
    name: "Locação residencial",
    description: "Aluguel de imóvel para moradia (Lei 8.245/91).",
    title: "CONTRATO DE LOCAÇÃO DE IMÓVEL RESIDENCIAL",
    fields: [
      { key: "locador_nome", label: "Locador (proprietário)", type: "text", required: true },
      { key: "locador_documento", label: "CPF/CNPJ do locador", type: "document", required: true },
      { key: "locatario_nome", label: "Locatário (inquilino)", type: "text", required: true },
      { key: "locatario_documento", label: "CPF/CNPJ do locatário", type: "document", required: true },
      { key: "imovel_endereco", label: "Endereço do imóvel", type: "textarea", required: true },
      { key: "valor_aluguel", label: "Valor mensal do aluguel", type: "money", required: true },
      { key: "dia_vencimento", label: "Dia do vencimento", type: "integer", required: true, hint: "dia do mês, 1 a 31" },
      { key: "prazo_meses", label: "Prazo (meses)", type: "integer", required: true, default: "30" },
      { key: "data_inicio", label: "Início da locação", type: "date", required: true },
      { key: "indice_reajuste", label: "Índice de reajuste", type: "text", required: true, default: "IPCA" },
      {
        key: "garantia",
        label: "Garantia",
        type: "text",
        required: true,
        default: "caução equivalente a 3 (três) aluguéis",
        hint: "caução, fiador, seguro-fiança ou título de capitalização",
      },
      ...foroEData,
    ],
    preamble:
      "Pelo presente instrumento particular, de um lado {{locador_nome}}, inscrito(a) no {{locador_documento}}, doravante denominado(a) LOCADOR(A), e de outro lado {{locatario_nome}}, inscrito(a) no {{locatario_documento}}, doravante denominado(a) LOCATÁRIO(A), têm entre si justo e contratado o seguinte:",
    clauses: [
      {
        title: "Do objeto",
        text: "O(A) LOCADOR(A) dá em locação ao(à) LOCATÁRIO(A) o imóvel situado em {{imovel_endereco}}, destinado exclusivamente a fins residenciais.",
      },
      {
        title: "Do prazo",
        text: "A locação vigorará pelo prazo de {{prazo_meses}} meses, com início em {{data_inicio}}.",
      },
      {
        title: "Do aluguel",
        text: "O aluguel mensal é de {{valor_aluguel}}, a ser pago até o dia {{dia_vencimento}} de cada mês. O atraso implicará multa de 10% (dez por cento) sobre o valor devido, juros de 1% (um por cento) ao mês e correção monetária.",
      },
      {
        title: "Do reajuste",
        text: "O aluguel será reajustado a cada 12 (doze) meses pela variação acumulada do {{indice_reajuste}} ou, na sua falta, por outro índice oficial que o substitua.",
      },
      {
        title: "Dos encargos",
        text: "Correm por conta do(a) LOCATÁRIO(A) as despesas de consumo de água, energia elétrica, gás, as taxas condominiais ordinárias e o IPTU, salvo disposição em contrário acordada por escrito.",
      },
      {
        title: "Da garantia",
        text: "Em garantia das obrigações assumidas, o(a) LOCATÁRIO(A) oferece {{garantia}}.",
      },
      {
        title: "Da conservação e devolução",
        text: "O(A) LOCATÁRIO(A) declara receber o imóvel em perfeito estado, conforme laudo de vistoria anexo, obrigando-se a devolvê-lo nas mesmas condições, ressalvado o desgaste natural pelo uso normal.",
      },
      {
        title: "Da rescisão",
        text: "A devolução antecipada do imóvel sujeitará o(a) LOCATÁRIO(A) ao pagamento de multa equivalente a 3 (três) aluguéis, proporcional ao período restante do contrato, nos termos do art. 4º da Lei 8.245/91.",
      },
      {
        title: "Do foro",
        text: "Fica eleito o foro da comarca de {{cidade_foro}} para dirimir quaisquer questões oriundas deste contrato.",
      },
    ],
    signatures: [
      { label: "LOCADOR(A)", nameField: "locador_nome" },
      { label: "LOCATÁRIO(A)", nameField: "locatario_nome" },
    ],
  },
  {
    id: "prestacao-servicos",
    name: "Prestação de serviços",
    description: "Contrato entre cliente e prestador (freelancer, empresa, autônomo).",
    title: "CONTRATO DE PRESTAÇÃO DE SERVIÇOS",
    fields: [
      { key: "contratante_nome", label: "Contratante (cliente)", type: "text", required: true },
      { key: "contratante_documento", label: "CPF/CNPJ do contratante", type: "document", required: true },
      { key: "contratado_nome", label: "Contratado (prestador)", type: "text", required: true },
      { key: "contratado_documento", label: "CPF/CNPJ do contratado", type: "document", required: true },
      { key: "servico_descricao", label: "Descrição dos serviços", type: "textarea", required: true },
      { key: "valor", label: "Valor total", type: "money", required: true },
      {
        key: "forma_pagamento",
        label: "Forma de pagamento",
        type: "text",
        required: true,
        default: "50% na assinatura e 50% na entrega",
      },
      { key: "prazo_entrega", label: "Prazo de entrega", type: "date", required: true },
      ...foroEData,
    ],
    preamble:
      "Pelo presente instrumento particular, {{contratante_nome}}, inscrito(a) no {{contratante_documento}}, doravante denominado(a) CONTRATANTE, e {{contratado_nome}}, inscrito(a) no {{contratado_documento}}, doravante denominado(a) CONTRATADO(A), ajustam o seguinte:",
    clauses: [
      { title: "Do objeto", text: "O(A) CONTRATADO(A) prestará ao(à) CONTRATANTE os seguintes serviços: {{servico_descricao}}." },
      { title: "Do prazo", text: "Os serviços deverão ser concluídos e entregues até {{prazo_entrega}}." },
      {
        title: "Do preço e pagamento",
        text: "Pelos serviços, o(a) CONTRATANTE pagará o valor total de {{valor}}, da seguinte forma: {{forma_pagamento}}.",
      },
      {
        title: "Das obrigações",
        text: "O(A) CONTRATANTE fornecerá as informações e acessos necessários à execução dos serviços. O(A) CONTRATADO(A) executará os serviços com zelo e técnica, mantendo sigilo sobre as informações recebidas.",
      },
      {
        title: "Da inexistência de vínculo",
        text: "Este contrato não gera vínculo empregatício entre as partes, sendo o(a) CONTRATADO(A) responsável por seus próprios encargos fiscais e previdenciários.",
      },
      {
        title: "Da rescisão",
        text: "O contrato poderá ser rescindido por qualquer das partes mediante aviso prévio por escrito de 15 (quinze) dias, sendo devidos os valores proporcionais aos serviços já executados.",
      },
      { title: "Do foro", text: "Fica eleito o foro da comarca de {{cidade_foro}} para dirimir quaisquer questões oriundas deste contrato." },
    ],
    signatures: [
      { label: "CONTRATANTE", nameField: "contratante_nome" },
      { label: "CONTRATADO(A)", nameField: "contratado_nome" },
    ],
  },
  {
    id: "promessa-compra-venda",
    name: "Promessa de compra e venda de imóvel",
    description: "Compromisso de compra e venda com sinal e saldo.",
    title: "INSTRUMENTO PARTICULAR DE PROMESSA DE COMPRA E VENDA DE IMÓVEL",
    fields: [
      { key: "vendedor_nome", label: "Promitente vendedor", type: "text", required: true },
      { key: "vendedor_documento", label: "CPF/CNPJ do vendedor", type: "document", required: true },
      { key: "comprador_nome", label: "Promissário comprador", type: "text", required: true },
      { key: "comprador_documento", label: "CPF/CNPJ do comprador", type: "document", required: true },
      { key: "imovel_endereco", label: "Endereço do imóvel", type: "textarea", required: true },
      { key: "imovel_matricula", label: "Matrícula do imóvel", type: "text", required: true },
      { key: "cartorio", label: "Cartório de Registro de Imóveis", type: "text", required: true },
      { key: "valor_total", label: "Valor total", type: "money", required: true },
      { key: "sinal", label: "Sinal (entrada)", type: "money", required: true },
      {
        key: "forma_pagamento_saldo",
        label: "Pagamento do saldo",
        type: "textarea",
        required: true,
        hint: "ex.: financiamento bancário, à vista na escritura, parcelas",
      },
      { key: "data_posse", label: "Data de entrega das chaves", type: "date", required: true },
      ...foroEData,
    ],
    preamble:
      "Pelo presente instrumento particular, {{vendedor_nome}}, inscrito(a) no {{vendedor_documento}}, doravante denominado(a) PROMITENTE VENDEDOR(A), e {{comprador_nome}}, inscrito(a) no {{comprador_documento}}, doravante denominado(a) PROMISSÁRIO(A) COMPRADOR(A), celebram a presente promessa de compra e venda, mediante as cláusulas a seguir:",
    clauses: [
      {
        title: "Do objeto",
        text: "O(A) PROMITENTE VENDEDOR(A), legítimo(a) proprietário(a) do imóvel situado em {{imovel_endereco}}, matrícula nº {{imovel_matricula}} do {{cartorio}}, promete vendê-lo ao(à) PROMISSÁRIO(A) COMPRADOR(A), livre e desembaraçado de quaisquer ônus.",
      },
      {
        title: "Do preço",
        text: "O preço total ajustado é de {{valor_total}}, sendo {{sinal}} pagos neste ato a título de sinal e princípio de pagamento, e o saldo da seguinte forma: {{forma_pagamento_saldo}}.",
      },
      {
        title: "Da posse",
        text: "A posse do imóvel será transmitida ao(à) PROMISSÁRIO(A) COMPRADOR(A) em {{data_posse}}, mediante a entrega das chaves.",
      },
      {
        title: "Das certidões e débitos",
        text: "O(A) PROMITENTE VENDEDOR(A) obriga-se a apresentar as certidões negativas necessárias e responde pelos débitos de IPTU, condomínio e demais encargos do imóvel até a data da posse.",
      },
      {
        title: "Da escritura",
        text: "Quitado o preço, as partes outorgarão a escritura definitiva de compra e venda, correndo por conta do(a) PROMISSÁRIO(A) COMPRADOR(A) as despesas de ITBI, escritura e registro.",
      },
      {
        title: "Do arrependimento",
        text: "Este contrato é celebrado em caráter irrevogável e irretratável. O inadimplemento de qualquer das partes sujeitará a parte infratora às perdas e danos e às penalidades previstas nos arts. 418 e 419 do Código Civil quanto ao sinal.",
      },
      { title: "Do foro", text: "Fica eleito o foro da comarca de {{cidade_foro}} para dirimir quaisquer questões oriundas deste contrato." },
    ],
    signatures: [
      { label: "PROMITENTE VENDEDOR(A)", nameField: "vendedor_nome" },
      { label: "PROMISSÁRIO(A) COMPRADOR(A)", nameField: "comprador_nome" },
    ],
  },
];

export function getTemplate(id: string): ContractTemplate | undefined {
  return TEMPLATES.find((t) => t.id === id);
}
