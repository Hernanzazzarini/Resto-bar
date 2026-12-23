import * as bcrypt from 'bcryptjs';
import dataSource from '../data-source';
import { Usuario } from '../../modules/usuarios/entities/usuario.entity';
import { Rol } from '../../common/enums/rol.enum';
import {
  Categoria,
  TipoCategoria,
} from '../../modules/carta/entities/categoria.entity';
import { Producto } from '../../modules/carta/entities/producto.entity';
import { FormaMesa, Mesa } from '../../modules/mesas/entities/mesa.entity';
import { generarQrToken } from '../../modules/mesas/mesas.service';

// Datos iniciales. Se puede correr varias veces: lo que ya existe no se duplica.
// Uso: npm run seed

async function crearDueno() {
  const repo = dataSource.getRepository(Usuario);
  const email = (
    process.env.SEED_DUENO_EMAIL ?? 'dueno@restobar.com'
  ).toLowerCase();
  const password = process.env.SEED_DUENO_PASSWORD ?? 'Cambiar1234';

  if (await repo.findOne({ where: { email } })) {
    console.log(`- Usuario ${email}: ya existe`);
    return;
  }
  await repo.save(
    repo.create({
      nombre: 'Dueño',
      email,
      rol: Rol.DUENO,
      passwordHash: await bcrypt.hash(password, 10),
    }),
  );
  console.log(`- Usuario dueño creado: ${email}`);
}

// Carta de EJEMPLO para probar. Los precios son inventados:
// cambialos desde Swagger o desde el panel cuando esté listo.
async function crearCartaDeEjemplo() {
  const categoriasRepo = dataSource.getRepository(Categoria);
  const productosRepo = dataSource.getRepository(Producto);

  if ((await categoriasRepo.count()) > 0) {
    console.log('- Carta: ya tiene categorías, no se cargó el ejemplo');
    return;
  }

  const carta = [
    {
      nombre: 'Hamburguesas',
      tipo: TipoCategoria.COMIDA,
      orden: 1,
      productos: [
        {
          nombre: 'Hamburguesa completa',
          descripcion: 'Doble carne, cheddar, panceta, huevo y papas',
          precio: 9800,
        },
        {
          nombre: 'Hamburguesa clásica',
          descripcion: 'Carne, lechuga, tomate y papas',
          precio: 7900,
        },
      ],
    },
    {
      nombre: 'Para picar',
      tipo: TipoCategoria.COMIDA,
      orden: 2,
      productos: [
        {
          nombre: 'Papas con cheddar',
          descripcion: 'Con panceta y verdeo',
          precio: 7200,
        },
        { nombre: 'Provoleta', descripcion: null, precio: 6500 },
      ],
    },
    {
      nombre: 'Cervezas',
      tipo: TipoCategoria.BEBIDA,
      orden: 3,
      productos: [
        {
          nombre: 'Cerveza tirada IPA',
          descripcion: 'Pinta 500 ml',
          precio: 4500,
        },
        {
          nombre: 'Cerveza tirada Rubia',
          descripcion: 'Pinta 500 ml',
          precio: 4000,
        },
      ],
    },
    {
      nombre: 'Sin alcohol',
      tipo: TipoCategoria.BEBIDA,
      orden: 4,
      productos: [
        { nombre: 'Agua sin gas', descripcion: '500 ml', precio: 2200 },
        {
          nombre: 'Limonada con menta',
          descripcion: 'Jarra 1 litro',
          precio: 3200,
        },
      ],
    },
  ];

  for (const c of carta) {
    const categoria = await categoriasRepo.save(
      categoriasRepo.create({ nombre: c.nombre, tipo: c.tipo, orden: c.orden }),
    );
    for (const p of c.productos) {
      await productosRepo.save(
        productosRepo.create({
          ...p,
          categoriaId: categoria.id,
          vaACocina: c.tipo === TipoCategoria.COMIDA, // bebidas no van a cocina
        }),
      );
    }
  }
  console.log('- Carta de ejemplo creada: 4 categorías y 8 productos');
}

// Las 14 mesas del croquis del diseño (posiciones en píxeles)
async function crearMesasDeEjemplo() {
  const repo = dataSource.getRepository(Mesa);
  if ((await repo.count()) > 0) {
    console.log('- Mesas: ya hay mesas cargadas, no se cargó el ejemplo');
    return;
  }

  const C = FormaMesa.CUADRADA;
  const R = FormaMesa.REDONDA;
  const mesas = [
    {
      numero: 1,
      posX: 32,
      posY: 112,
      ancho: 100,
      alto: 100,
      forma: C,
      capacidad: 4,
    },
    {
      numero: 2,
      posX: 162,
      posY: 112,
      ancho: 100,
      alto: 100,
      forma: C,
      capacidad: 2,
    },
    {
      numero: 3,
      posX: 292,
      posY: 112,
      ancho: 100,
      alto: 100,
      forma: C,
      capacidad: 4,
    },
    {
      numero: 4,
      posX: 422,
      posY: 112,
      ancho: 100,
      alto: 100,
      forma: C,
      capacidad: 4,
    },
    {
      numero: 5,
      posX: 574,
      posY: 104,
      ancho: 116,
      alto: 116,
      forma: R,
      capacidad: 6,
    },
    {
      numero: 6,
      posX: 32,
      posY: 252,
      ancho: 100,
      alto: 100,
      forma: C,
      capacidad: 4,
    },
    {
      numero: 7,
      posX: 162,
      posY: 252,
      ancho: 100,
      alto: 100,
      forma: C,
      capacidad: 4,
    },
    {
      numero: 8,
      posX: 292,
      posY: 252,
      ancho: 100,
      alto: 100,
      forma: C,
      capacidad: 2,
    },
    {
      numero: 9,
      posX: 422,
      posY: 252,
      ancho: 100,
      alto: 100,
      forma: C,
      capacidad: 4,
    },
    {
      numero: 10,
      posX: 574,
      posY: 244,
      ancho: 116,
      alto: 116,
      forma: R,
      capacidad: 6,
    },
    {
      numero: 11,
      posX: 32,
      posY: 392,
      ancho: 230,
      alto: 100,
      forma: C,
      capacidad: 8,
    },
    {
      numero: 12,
      posX: 292,
      posY: 392,
      ancho: 100,
      alto: 100,
      forma: C,
      capacidad: 4,
    },
    {
      numero: 13,
      posX: 422,
      posY: 392,
      ancho: 100,
      alto: 100,
      forma: C,
      capacidad: 4,
    },
    {
      numero: 14,
      posX: 552,
      posY: 392,
      ancho: 100,
      alto: 100,
      forma: C,
      capacidad: 2,
    },
  ];

  for (const m of mesas) {
    await repo.save(
      repo.create({ ...m, zona: 'Salón', qrToken: generarQrToken() }),
    );
  }
  console.log('- Mesas de ejemplo creadas: 14');
}

async function seed() {
  await dataSource.initialize();
  await crearDueno();
  await crearCartaDeEjemplo();
  await crearMesasDeEjemplo();
  await dataSource.destroy();
}

seed().catch((error) => {
  console.error('Error en el seed:', error);
  process.exit(1);
});
