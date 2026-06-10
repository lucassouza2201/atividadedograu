const express = require('express'); 
const app = express();


app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('public')); 


const empresas = []; 


const IMPOSTO_GLOBAL = 0.10;
const meuCarrinho = {
    produtos: [],
    adicionarProduto(nome, preco) {
        const novoProduto = { nome, preco: parseFloat(preco) || 0 };
        this.produtos.push(novoProduto);
    },
    gerarRecibo() {
        const total = this.produtos.reduce((acumulador, produto) => acumulador + produto.preco, 0);
        const totalComImposto = total + (total * IMPOSTO_GLOBAL);
        return {
            itens: this.produtos,
            totalComImposto: totalComImposto.toFixed(2)
        };
    },
    limpar() {
        this.produtos = [];
    }
};


app.post('/api/global-carrinho', (req, res) => {
    const { nome, preco } = req.body;
    meuCarrinho.adicionarProduto(nome, preco);
    res.json({ mensagem: 'Produto adicionado ao carrinho global!', carrinho: meuCarrinho.produtos });
});

app.get('/api/global-recibo', (req, res) => {
    res.json(meuCarrinho.gerarRecibo());
});

app.delete('/api/global-carrinho', (req, res) => {
    meuCarrinho.limpar();
    res.json({ mensagem: 'Carrinho global limpo!' });
});


// Cadastrar Empresa 
app.post('/empresa', (req, res) => { 
    const { nome, cnpj, endereco, culinaria, taxaEntrega } = req.body;
    const novaEmpresa = {
        id: Date.now(), 
        nome, 
        cnpj, 
        endereco, 
        culinaria,
        taxaEntrega: parseFloat(taxaEntrega) || 0, 
        produtos: [] // Inicia vazio 
    };
    empresas.push(novaEmpresa); 
    res.json({ mensagem: 'Empresa cadastrada!', empresa: novaEmpresa }); 
});

// Listar todas as empresas 
app.get('/empresas', (req, res) => { 
    res.json(empresas);
});



// Cadastrar Produto no cardápio de uma empresa específica 
app.post('/produto/:empresaId', (req, res) => { 
    const { nome, descricao, preco, categoria } = req.body; 
    
    // Procura a empresa usando o método .find() 
    const empresa = empresas.find(e => e.id === parseInt(req.params.empresaId)); 
    if (!empresa) {
        return res.status(404).json({ erro: 'Empresa não encontrada' }); 
    }
    
    const produto = {
        id: Date.now(), 
        nome, 
        descricao,
        preco: parseFloat(preco) || 0, 
        categoria,
        disponivel: true // Campo para o bônus 
    };
    
    empresa.produtos.push(produto); 
    res.json({ mensagem: 'Produto cadastrado com sucesso!', produto });
});



// Relatório de Cardápio com .map() 
app.get('/relatorio/cardapio/:empresaId', (req, res) => {
    const empresa = empresas.find(e => e.id === parseInt(req.params.empresaId));
    if (!empresa) return res.status(404).json({ erro: 'Empresa não encontrada' });

    const cardapioSimplificado = empresa.produtos.map(p => ({
        nome: p.nome,
        precoFormatado: `R$ ${p.preco.toFixed(2)}`,
        categoria: p.categoria
    }));

    res.json(cardapioSimplificado);
});

//  Relatório por Categoria com .filter() 
app.get('/relatorio/categoria/:empresaId/:categoria', (req, res) => {
    const empresa = empresas.find(e => e.id === parseInt(req.params.empresaId));
    if (!empresa) return res.status(404).json({ erro: 'Empresa não encontrada' });

    const categoriaBuscada = req.params.categoria.toLowerCase();

    const produtosFiltrados = empresa.produtos.filter(p => 
        p.categoria.toLowerCase() === categoriaBuscada && p.disponivel === true
    );

    res.json(produtosFiltrados);
});

//  Relatório de Valor Total com .reduce() 

app.get('/relatorio/total/:empresaId', (req, res) => { 
    const empresa = empresas.find(e => e.id === parseInt(req.params.empresaId));
    if (!empresa) return res.status(404).json({ erro: 'Empresa não encontrada' });

    const valorTotalCardapio = empresa.produtos.reduce((acc, p) => acc + p.preco, 0);

    res.json({
        empresa: empresa.nome,
        valorTotalCardapio: valorTotalCardapio
    });
});

//  Relatório Resumo com for...of
app.get('/relatorio/resumo', (req, res) => { 
    const resumo = []; 
    for (const empresa of empresas) { 
        const total = empresa.produtos.reduce((acc, p) => acc + p.preco, 0); 
        const media = empresa.produtos.length > 0 
            ? total / empresa.produtos.length 
            : 0;
        // CORRIGIDO: de 'resumed.push' para 'resumo.push'
        resumo.push({ 
            empresa: empresa.nome, 
            totalProdutos: empresa.produtos.length, 
            precoMedio: media.toFixed(2) 
        });
    }
    res.json(resumo); 
});


app.post('/pedido', (req, res) => { 
    const { empresaId, produtosIds } = req.body; 

    const empresa = empresas.find(e => e.id === parseInt(empresaId));
    if (!empresa) return res.status(404).json({ erro: 'Empresa não encontrada' });

    // Converte os IDs recebidos para número caso venham como string do front-end
    const idsNumericos = produtosIds.map(id => parseInt(id));

    const itensFiltrados = empresa.produtos.filter(p => 
        idsNumericos.includes(p.id) && p.disponivel === true
    );

    const listaItens = itensFiltrados.map(p => ({
        nome: p.nome,
        preco: p.preco
    }));

    const subtotal = itensFiltrados.reduce((acc, p) => acc + p.preco, 0);
    const totalFinal = subtotal + empresa.taxaEntrega;

    res.json({
        empresa: empresa.nome,
        itens: listaItens,
        subtotal: subtotal,
        taxaEntrega: empresa.taxaEntrega,
        totalFinal: totalFinal
    });
});

// ATIVAÇÃO DO SERVIDOR 
app.listen(3000, () => { 
    console.log('Servidor rodando em http://localhost:3000'); 
});