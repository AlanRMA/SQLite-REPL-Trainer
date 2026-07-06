/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DatabaseTemplate } from './types';

export const DATABASE_TEMPLATES: DatabaseTemplate[] = [
  {
    id: 'escola',
    name: 'Escola (Acadêmico)',
    icon: 'GraduationCap',
    description: 'Gerencie alunos, professores, disciplinas e notas de matrículas. Ideal para entender chaves estrangeiras compostas e agregação básica.',
    initialSql: `
-- Criando tabelas
CREATE TABLE professores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  departamento TEXT NOT NULL,
  email TEXT UNIQUE
);

CREATE TABLE disciplinas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  professor_id INTEGER,
  creditos INTEGER DEFAULT 4,
  FOREIGN KEY (professor_id) REFERENCES professores(id) ON DELETE SET NULL
);

CREATE TABLE alunos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  email TEXT UNIQUE,
  data_nascimento TEXT,
  cidade TEXT
);

CREATE TABLE matriculas (
  aluno_id INTEGER,
  disciplina_id INTEGER,
  data_matricula TEXT NOT NULL,
  nota REAL,
  PRIMARY KEY (aluno_id, disciplina_id),
  FOREIGN KEY (aluno_id) REFERENCES alunos(id) ON DELETE CASCADE,
  FOREIGN KEY (disciplina_id) REFERENCES disciplinas(id) ON DELETE CASCADE
);

-- Inserindo Professores
INSERT INTO professores (nome, departamento, email) VALUES 
('Carlos Souza', 'Computação', 'carlos.souza@escola.com'),
('Ana Maria', 'Matemática', 'ana.maria@escola.com'),
('Roberto Santos', 'Física', 'roberto.santos@escola.com'),
('Julia Costa', 'Letras', 'julia.costa@escola.com');

-- Inserindo Disciplinas
INSERT INTO disciplinas (nome, professor_id, creditos) VALUES 
('Banco de Dados', 1, 4),
('Algoritmos', 1, 6),
('Cálculo I', 2, 6),
('Física Geral', 3, 4),
('Estruturas de Dados', 1, 4),
('Álgebra Linear', 2, 4);

-- Inserindo Alunos
INSERT INTO alunos (nome, email, data_nascimento, cidade) VALUES 
('Lucas Pereira', 'lucas.p@email.com', '2002-05-14', 'São Paulo'),
('Beatriz Silva', 'beatriz.s@email.com', '2001-09-22', 'Rio de Janeiro'),
('Pedro Henrique', 'pedro.h@email.com', '2003-01-10', 'Belo Horizonte'),
('Mariana Souza', 'mariana.s@email.com', '2002-11-05', 'São Paulo'),
('Gabriel Santos', 'gabriel.s@email.com', '2000-03-30', 'Salvador'),
('Juliana Oliveira', 'juliana.o@email.com', '2001-07-15', 'Curitiba');

-- Inserindo Matrículas
INSERT INTO matriculas (aluno_id, disciplina_id, data_matricula, nota) VALUES 
(1, 1, '2024-02-15', 8.5),
(1, 2, '2024-02-15', 7.0),
(1, 3, '2024-02-16', 5.5),
(2, 1, '2024-02-15', 9.2),
(2, 5, '2024-02-17', 8.8),
(3, 3, '2024-02-16', 4.0),
(3, 6, '2024-02-16', 7.5),
(4, 1, '2024-02-15', 10.0),
(4, 2, '2024-02-15', 9.5),
(4, 5, '2024-02-17', 9.0),
(5, 3, '2024-02-16', 6.8),
(5, 4, '2024-02-18', 8.0),
(6, 1, '2024-02-15', 7.8),
(6, 6, '2024-02-16', 8.2);
`,
    challenges: [
      {
        id: 'escola_1',
        title: 'Lista de Chamada Básica',
        description: 'Selecione o nome e o e-mail de todos os alunos cadastrados, ordenados alfabeticamente pelo nome.',
        difficulty: 'Fácil',
        starterQuery: 'SELECT ... FROM alunos ...',
        expectedQuery: 'SELECT nome, email FROM alunos ORDER BY nome ASC;',
        hint: 'Use a cláusula ORDER BY na coluna nome de forma ascendente (ASC).'
      },
      {
        id: 'escola_2',
        title: 'Alunos Aprovados com Destaque',
        description: 'Selecione o ID do aluno, o ID da disciplina e a nota de todas as matrículas onde a nota foi maior ou igual a 9.0.',
        difficulty: 'Fácil',
        starterQuery: 'SELECT aluno_id, disciplina_id, nota FROM matriculas WHERE ...',
        expectedQuery: 'SELECT aluno_id, disciplina_id, nota FROM matriculas WHERE nota >= 9.0;',
        hint: 'Use o operador de comparação >= na cláusula WHERE filtrando pela nota.'
      },
      {
        id: 'escola_3',
        title: 'Quais Professores Dão Quais Aulas?',
        description: 'Selecione o nome da disciplina e o nome do professor responsável por ela. Use um INNER JOIN entre disciplinas e professores.',
        difficulty: 'Médio',
        starterQuery: 'SELECT disciplinas.nome AS disciplina, professores.nome AS professor \nFROM disciplinas \nINNER JOIN professores ON ...',
        expectedQuery: 'SELECT disciplinas.nome AS disciplina, professores.nome AS professor FROM disciplinas INNER JOIN professores ON disciplinas.professor_id = professores.id;',
        hint: 'Combine as tabelas comparando disciplinas.professor_id com professores.id.'
      },
      {
        id: 'escola_4',
        title: 'Contagem de Alunos por Matéria',
        description: 'Mostre o nome da disciplina e a quantidade total de alunos matriculados nela. Nomeie a coluna de contagem como "total_alunos". Ordene do maior para o menor.',
        difficulty: 'Médio',
        starterQuery: 'SELECT disciplinas.nome, COUNT(...) AS total_alunos \nFROM disciplinas \nJOIN matriculas ON ... \nGROUP BY ...',
        expectedQuery: 'SELECT disciplinas.nome, COUNT(matriculas.aluno_id) AS total_alunos FROM disciplinas JOIN matriculas ON disciplinas.id = matriculas.disciplina_id GROUP BY disciplinas.nome ORDER BY total_alunos DESC;',
        hint: 'Use JOIN para ligar as tabelas, agrupe por disciplinas.nome (GROUP BY) e conte as matrículas com COUNT.'
      },
      {
        id: 'escola_5',
        title: 'A Maior Nota em Banco de Dados',
        description: 'Encontre o nome do aluno que obteve a maior nota na disciplina de "Banco de Dados" e mostre também a sua nota. Filtre pelo nome exato da disciplina.',
        difficulty: 'Difícil',
        starterQuery: 'SELECT alunos.nome, matriculas.nota \nFROM matriculas \nJOIN alunos ON ... \nJOIN disciplinas ON ... \nWHERE disciplinas.nome = \'Banco de Dados\' \nORDER BY ... LIMIT 1;',
        expectedQuery: "SELECT alunos.nome, matriculas.nota FROM matriculas JOIN alunos ON matriculas.aluno_id = alunos.id JOIN disciplinas ON matriculas.disciplina_id = disciplinas.id WHERE disciplinas.nome = 'Banco de Dados' ORDER BY matriculas.nota DESC LIMIT 1;",
        hint: 'Junte as três tabelas (matriculas, alunos, disciplinas), filtre por disciplinas.nome = "Banco de Dados", ordene as notas de forma decrescente (DESC) e use LIMIT 1 para pegar apenas o primeiro.'
      }
    ]
  },
  {
    id: 'ecommerce',
    name: 'E-Commerce (Loja Virtual)',
    icon: 'ShoppingBag',
    description: 'Base de dados de clientes, produtos, pedidos e itens de pedidos. Ideal para treinar análises financeiras e joins triplos.',
    initialSql: `
-- Criando tabelas
CREATE TABLE clientes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  cidade TEXT
);

CREATE TABLE produtos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  categoria TEXT NOT NULL,
  preco REAL NOT NULL,
  estoque INTEGER DEFAULT 0
);

CREATE TABLE pedidos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente_id INTEGER,
  data_pedido TEXT NOT NULL,
  status TEXT DEFAULT 'Pendente',
  FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE
);

CREATE TABLE itens_pedido (
  pedido_id INTEGER,
  produto_id INTEGER,
  quantidade INTEGER NOT NULL,
  preco_unitario REAL NOT NULL,
  PRIMARY KEY (pedido_id, produto_id),
  FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE,
  FOREIGN KEY (produto_id) REFERENCES produtos(id) ON DELETE SET NULL
);

-- Inserindo Clientes
INSERT INTO clientes (nome, email, cidade) VALUES 
('Aline Silveira', 'aline.s@loja.com', 'São Paulo'),
('Bruno Mello', 'bruno.m@loja.com', 'Porto Alegre'),
('Carla Souza', 'carla.s@loja.com', 'Rio de Janeiro'),
('Diego Ramos', 'diego.r@loja.com', 'São Paulo'),
('Eduarda Lima', 'eduarda.l@loja.com', 'Salvador'),
('Fernando Cruz', 'fernando.c@loja.com', 'Recife');

-- Inserindo Produtos
INSERT INTO produtos (nome, categoria, preco, estoque) VALUES 
('iPhone 15', 'Eletrônicos', 5999.00, 15),
('Smart TV 55"', 'Eletrônicos', 2799.00, 10),
('Notebook Dell', 'Informática', 4299.00, 8),
('Teclado Mecânico', 'Informática', 350.00, 25),
('Fone Bluetooth', 'Acessórios', 199.00, 50),
('Carregador Rápido', 'Acessórios', 89.90, 100),
('Cadeira Gamer', 'Móveis', 1200.00, 5);

-- Inserindo Pedidos
INSERT INTO pedidos (cliente_id, data_pedido, status) VALUES 
(1, '2024-03-01', 'Entregue'),
(2, '2024-03-02', 'Entregue'),
(1, '2024-03-05', 'Processando'),
(3, '2024-03-05', 'Entregue'),
(4, '2024-03-06', 'Pendente'),
(1, '2024-03-08', 'Pendente');

-- Inserindo Itens dos Pedidos
INSERT INTO itens_pedido (pedido_id, produto_id, quantidade, preco_unitario) VALUES 
(1, 1, 1, 5999.00), -- Aline comprou iPhone
(1, 5, 2, 199.00),  -- Aline comprou Fones
(2, 3, 1, 4299.00), -- Bruno comprou Notebook
(2, 4, 1, 350.00),  -- Bruno comprou Teclado
(3, 6, 1, 89.90),   -- Aline comprou Carregador
(4, 2, 1, 2799.00), -- Carla comprou TV
(4, 5, 1, 199.00),  -- Carla comprou Fone
(5, 7, 1, 1200.00); -- Diego comprou Cadeira
`,
    challenges: [
      {
        id: 'ecommerce_1',
        title: 'Filtrando Eletrônicos de Valor',
        description: 'Selecione o nome e o preço de todos os produtos da categoria "Eletrônicos" que custam mais de R$ 3.000,00.',
        difficulty: 'Fácil',
        starterQuery: "SELECT nome, preco FROM produtos WHERE categoria = 'Eletrônicos' AND ...",
        expectedQuery: "SELECT nome, preco FROM produtos WHERE categoria = 'Eletrônicos' AND preco > 3000.00;",
        hint: "Combine a categoria com o filtro de preco usando o operador AND."
      },
      {
        id: 'ecommerce_2',
        title: 'Faturamento de Pedidos',
        description: 'Para cada pedido feito, calcule o valor total faturado (soma de quantidade * preco_unitario). Retorne o "pedido_id" e o "valor_total". Ordene do maior valor para o menor.',
        difficulty: 'Médio',
        starterQuery: 'SELECT pedido_id, SUM(...) AS valor_total \nFROM itens_pedido \nGROUP BY ... \nORDER BY ...',
        expectedQuery: 'SELECT pedido_id, SUM(quantidade * preco_unitario) AS valor_total FROM itens_pedido GROUP BY pedido_id ORDER BY valor_total DESC;',
        hint: 'Multiplique as colunas quantidade e preco_unitario dentro do agregador SUM(), agrupe por pedido_id e faça a ordenação.'
      },
      {
        id: 'ecommerce_3',
        title: 'Clientes de São Paulo e Seus Pedidos',
        description: 'Mostre o nome do cliente e a quantidade total de pedidos que ele realizou. Filtre apenas para clientes que moram na cidade de "São Paulo". Se o cliente não tiver pedidos, mostre 0 (ou use INNER JOIN para mostrar apenas os que têm). Nomeie a coluna como "total_pedidos".',
        difficulty: 'Médio',
        starterQuery: "SELECT clientes.nome, COUNT(pedidos.id) AS total_pedidos \nFROM clientes \nJOIN pedidos ON ... \nWHERE clientes.cidade = 'São Paulo' \nGROUP BY ...",
        expectedQuery: "SELECT clientes.nome, COUNT(pedidos.id) AS total_pedidos FROM clientes JOIN pedidos ON clientes.id = pedidos.cliente_id WHERE clientes.cidade = 'São Paulo' GROUP BY clientes.nome;",
        hint: 'Use JOIN ligando clientes a pedidos, aplique WHERE para a cidade de São Paulo, agrupe pelo nome do cliente e conte os IDs de pedidos.'
      },
      {
        id: 'ecommerce_4',
        title: 'Clientes Sem Atividade',
        description: 'Encontre o nome e o e-mail de todos os clientes que NUNCA fizeram nenhum pedido. Use um LEFT JOIN e filtre as linhas vazias.',
        difficulty: 'Difícil',
        starterQuery: 'SELECT clientes.nome, clientes.email \nFROM clientes \nLEFT JOIN pedidos ON ... \nWHERE ... IS NULL;',
        expectedQuery: 'SELECT clientes.nome, clientes.email FROM clientes LEFT JOIN pedidos ON clientes.id = pedidos.cliente_id WHERE pedidos.id IS NULL;',
        hint: 'No LEFT JOIN, clientes que não têm pedidos terão a coluna pedidos.id como NULL. Use pedidos.id IS NULL no WHERE.'
      },
      {
        id: 'ecommerce_5',
        title: 'Ranking de Vendas por Categoria',
        description: 'Selecione o nome da categoria e o valor total em vendas gerado por ela (soma da quantidade de itens de pedido multiplicada pelo preço unitário). Nomeie a coluna como "vendas_totais" e ordene de forma decrescente.',
        difficulty: 'Difícil',
        starterQuery: 'SELECT produtos.categoria, SUM(...) AS vendas_totais \nFROM itens_pedido \nJOIN produtos ON ... \nGROUP BY ... \nORDER BY ...',
        expectedQuery: 'SELECT produtos.categoria, SUM(itens_pedido.quantidade * itens_pedido.preco_unitario) AS vendas_totais FROM itens_pedido JOIN produtos ON itens_pedido.produto_id = produtos.id GROUP BY produtos.categoria ORDER BY vendas_totais DESC;',
        hint: 'Faça um JOIN entre itens_pedido e produtos para conseguir a categoria, agrupe por produtos.categoria e calcule a soma da multiplicação.'
      }
    ]
  },
  {
    id: 'biblioteca',
    name: 'Biblioteca Pública',
    icon: 'BookOpen',
    description: 'Catálogo de livros, autores, membros inscritos e histórico de empréstimos pendentes e devolvidos.',
    initialSql: `
-- Criando tabelas
CREATE TABLE autores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  nacionalidade TEXT
);

CREATE TABLE livros (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  autor_id INTEGER,
  ano_publicacao INTEGER,
  genero TEXT,
  FOREIGN KEY (autor_id) REFERENCES autores(id) ON DELETE SET NULL
);

CREATE TABLE membros (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  data_adesao TEXT NOT NULL,
  telefone TEXT
);

CREATE TABLE emprestimos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  livro_id INTEGER,
  membro_id INTEGER,
  data_emprestimo TEXT NOT NULL,
  data_devolucao TEXT,
  status TEXT DEFAULT 'Ativo', -- 'Ativo', 'Devolvido', 'Atrasado'
  FOREIGN KEY (livro_id) REFERENCES livros(id) ON DELETE CASCADE,
  FOREIGN KEY (membro_id) REFERENCES membros(id) ON DELETE CASCADE
);

-- Inserindo Autores
INSERT INTO autores (nome, nacionalidade) VALUES 
('Machado de Assis', 'Brasileira'),
('J.K. Rowling', 'Britânica'),
('George Orwell', 'Britânica'),
('Gabriel García Márquez', 'Colombiana'),
('Clarice Lispector', 'Brasileira');

-- Inserindo Livros
INSERT INTO livros (titulo, autor_id, ano_publicacao, genero) VALUES 
('Dom Casmurro', 1, 1899, 'Romance'),
('Memórias Póstumas de Brás Cubas', 1, 1881, 'Romance'),
('Harry Potter e a Pedra Filosofal', 2, 1997, 'Fantasia'),
('Harry Potter e a Câmara Secreta', 2, 1998, 'Fantasia'),
('1984', 3, 1949, 'Ficção Científica'),
('A Revolução dos Bichos', 3, 1945, 'Sátira Política'),
('Cem Anos de Solidão', 4, 1967, 'Realismo Mágico'),
('A Hora da Estrela', 5, 1977, 'Romance');

-- Inserindo Membros
INSERT INTO membros (nome, data_adesao, telefone) VALUES 
('Roberto Carlos', '2023-01-15', '11-98888-8888'),
('Patricia Poeta', '2023-05-20', '21-97777-7777'),
('Sandra Annenberg', '2023-11-01', '31-96666-6666'),
('Evaristo Costa', '2024-01-10', '11-95555-5555');

-- Inserindo Empréstimos
INSERT INTO emprestimos (livro_id, membro_id, data_emprestimo, data_devolucao, status) VALUES 
(1, 1, '2024-02-01', '2024-02-15', 'Devolvido'),
(3, 1, '2024-02-20', '2024-03-05', 'Devolvido'),
(5, 2, '2024-02-25', NULL, 'Ativo'),
(7, 3, '2024-03-01', NULL, 'Ativo'),
(2, 4, '2024-03-02', '2024-03-10', 'Devolvido'),
(6, 4, '2024-03-05', NULL, 'Ativo'),
(3, 2, '2024-03-06', NULL, 'Ativo');
`,
    challenges: [
      {
        id: 'biblioteca_1',
        title: 'Livros e Seus Criadores',
        description: 'Selecione o título do livro e o nome correspondente de seu autor para todos os livros cadastrados.',
        difficulty: 'Fácil',
        starterQuery: 'SELECT livros.titulo, autores.nome \nFROM livros \nINNER JOIN autores ON ...',
        expectedQuery: 'SELECT livros.titulo, autores.nome FROM livros INNER JOIN autores ON livros.autor_id = autores.id;',
        hint: 'Ligue a tabela livros com autores ligando o campo livros.autor_id ao campo autores.id.'
      },
      {
        id: 'biblioteca_2',
        title: 'Obras Modernas',
        description: 'Selecione o título e o ano de publicação de todos os livros publicados após o ano de 1950, ordenados do mais recente para o mais antigo.',
        difficulty: 'Fácil',
        starterQuery: 'SELECT titulo, ano_publicacao FROM livros WHERE ... ORDER BY ...',
        expectedQuery: 'SELECT titulo, ano_publicacao FROM livros WHERE ano_publicacao > 1950 ORDER BY ano_publicacao DESC;',
        hint: 'Use a cláusula WHERE com > 1950 e ordene com ORDER BY ano_publicacao DESC.'
      },
      {
        id: 'biblioteca_3',
        title: 'Membros com Empréstimos Ativos',
        description: 'Descubra quais membros estão com livros em mãos atualmente. Selecione o nome do membro, o título do livro emprestado e a data do empréstimo de todos os empréstimos com status "Ativo".',
        difficulty: 'Médio',
        starterQuery: "SELECT membros.nome AS membro, livros.titulo AS livro, emprestimos.data_emprestimo \nFROM emprestimos \nJOIN membros ON ... \nJOIN livros ON ... \nWHERE emprestimos.status = 'Ativo';",
        expectedQuery: "SELECT membros.nome AS membro, livros.titulo AS livro, emprestimos.data_emprestimo FROM emprestimos JOIN membros ON emprestimos.membro_id = membros.id JOIN livros ON emprestimos.livro_id = livros.id WHERE emprestimos.status = 'Ativo';",
        hint: 'Faça um INNER JOIN duplo ligando emprestimos a membros e livros, e filtre pelo status "Ativo".'
      },
      {
        id: 'biblioteca_4',
        title: 'Ranking de Autores Produtivos',
        description: 'Conte quantos livros cada autor tem catalogado nesta biblioteca. Retorne o nome do autor e a quantidade correspondente de livros com o nome de coluna "quantidade_livros". Ordene de forma decrescente.',
        difficulty: 'Médio',
        starterQuery: 'SELECT autores.nome, COUNT(...) AS quantidade_livros \nFROM autores \nJOIN livros ON ... \nGROUP BY ... \nORDER BY ...',
        expectedQuery: 'SELECT autores.nome, COUNT(livros.id) AS quantidade_livros FROM autores JOIN livros ON autores.id = livros.autor_id GROUP BY autores.nome ORDER BY quantidade_livros DESC;',
        hint: 'Utilize JOIN entre autores e livros, agrupe (GROUP BY) pelo nome do autor e utilize COUNT() nas linhas para contar o total.'
      },
      {
        id: 'biblioteca_5',
        title: 'Gênero Mais Popular',
        description: 'Qual é o gênero de livro mais emprestado de toda a biblioteca? Retorne o gênero e o número total de empréstimos desse gênero como "total_emprestimos". Limite a resposta em apenas 1 registro para mostrar o campeão.',
        difficulty: 'Difícil',
        starterQuery: 'SELECT livros.genero, COUNT(...) AS total_emprestimos \nFROM emprestimos \nJOIN livros ON ... \nGROUP BY ... \nORDER BY ... LIMIT 1;',
        expectedQuery: 'SELECT livros.genero, COUNT(emprestimos.id) AS total_emprestimos FROM emprestimos JOIN livros ON emprestimos.livro_id = livros.id GROUP BY livros.genero ORDER BY total_emprestimos DESC LIMIT 1;',
        hint: 'Junte emprestimos com livros, agrupe pelo genero do livro, conte o total de empréstimos, ordene em ordem decrescente (DESC) e utilize LIMIT 1.'
      }
    ]
  },
  {
    id: 'vazio',
    name: 'Banco Vazio (Crie Você Mesmo)',
    icon: 'Database',
    description: 'Comece com um banco de dados SQLite zerado. Perfeito para praticar comandos DDL como CREATE TABLE, ALTER TABLE e operações INSERT do zero.',
    initialSql: `-- Comece a criar suas tabelas aqui!
-- Exemplo:
-- CREATE TABLE alunos (id INTEGER PRIMARY KEY, nome TEXT);
`,
    challenges: []
  }
];

export const SQL_CHEATSHEET = [
  {
    category: 'Consultas Básicas',
    commands: [
      { sql: 'SELECT * FROM tabela;', desc: 'Seleciona todas as colunas e linhas de uma tabela.' },
      { sql: 'SELECT col1, col2 FROM tabela;', desc: 'Seleciona colunas específicas.' },
      { sql: 'SELECT DISTINCT col FROM tabela;', desc: 'Remove valores duplicados do resultado.' },
      { sql: 'SELECT * FROM tabela LIMIT 10;', desc: 'Limita o resultado a 10 linhas.' }
    ]
  },
  {
    category: 'Filtros (WHERE)',
    commands: [
      { sql: "SELECT * FROM tabela WHERE coluna = 'valor';", desc: 'Filtra por correspondência exata.' },
      { sql: 'SELECT * FROM tabela WHERE preco > 100 AND estoque < 10;', desc: 'Combina filtros lógicos.' },
      { sql: "SELECT * FROM tabela WHERE nome LIKE 'Ana%';", desc: 'Busca por padrão (começa com "Ana").' },
      { sql: 'SELECT * FROM tabela WHERE valor IS NULL;', desc: 'Filtra registros vazios (NULL).' },
      { sql: 'SELECT * FROM tabela WHERE id IN (1, 2, 5);', desc: 'Filtra por lista de valores.' }
    ]
  },
  {
    category: 'Junções (JOINs)',
    commands: [
      { sql: 'SELECT * FROM t1 INNER JOIN t2 ON t1.fk = t2.id;', desc: 'Combina linhas correspondentes em ambas as tabelas.' },
      { sql: 'SELECT * FROM t1 LEFT JOIN t2 ON t1.fk = t2.id;', desc: 'Mantém todas as linhas da tabela esquerda (t1).' }
    ]
  },
  {
    category: 'Agregações & Grupos',
    commands: [
      { sql: 'SELECT COUNT(*) FROM tabela;', desc: 'Conta o número total de linhas.' },
      { sql: 'SELECT categoria, AVG(preco) FROM tabela GROUP BY categoria;', desc: 'Agrupa linhas por categoria e calcula a média de preços.' },
      { sql: 'SELECT cliente_id, SUM(total) FROM pedidos GROUP BY cliente_id HAVING SUM(total) > 500;', desc: 'Filtra os grupos gerados (HAVING).' }
    ]
  }
];
