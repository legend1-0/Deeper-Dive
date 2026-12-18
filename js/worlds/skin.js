// Biology: the skin.
// Model: "Anatomy of the skin" by E-learning UMCG (sketchfab.com/eLearningUMCG), CC BY-NC-SA 4.0.
// Each part: which meshes it uses, its colour, where it flies when pulled apart,
// a plain-words lesson (teach), then a quick check question.

export const skin = {
  id: 'skin',
  subject: 'Biology',
  topic: 'Skin',
  title: 'Your skin, layer by layer',
  intro: 'Your skin is not one sheet. It is a stack of layers, each with its own job, plus glands, hairs, nerves and blood vessels packed inside. Pull it apart and tap any part to learn it.',
  model: 'models/skin.json',
  credit: { text: '3D model: "Anatomy of the skin" by E-learning UMCG, CC BY-NC-SA 4.0', url: 'https://sketchfab.com/3d-models/anatomy-of-the-skin-56c98c3710d94360a3481dc81aa4910f' },
  drop: ['Epidermis'],                // the label ruler that ships inside the model
  parts: [
    {
      id: 'corneum', name: 'Outer dead layer', sci: 'Stratum corneum', layer: 'Epidermis',
      meshes: ['Big'], color: '#b9876a', dir: [0, 1.35, 0],
      teach: [
        'This is the part of your skin you can actually touch, and it is made of dead cells.',
        'Think of it like the roof tiles on a house. The tiles are not alive, but they keep the rain out. These flat, dead cells are filled with keratin, the same tough stuff as your fingernails. Together they keep water inside your body and germs outside.',
        'They rub off all the time (a lot of house dust is old skin!) and new ones move up to replace them.'
      ],
      check: {
        q: 'What is the very top layer of your skin made of?',
        options: ['Living cells that are growing', 'Dead cells filled with keratin', 'A thin layer of fat'],
        answer: 1,
        why: 'The top layer is dead on purpose. Dead, tough cells make a waterproof shield that can rub off without hurting you.'
      }
    },
    {
      id: 'epidermis', name: 'Epidermis', sci: 'Living layers of the epidermis', layer: 'Epidermis',
      meshes: ['Extract6', 'PM3D_Cube3D5_953', 'PM3D_Cube3D2', 'Epischdermis'], color: '#8d5b3e', dir: [0, .85, 0],
      teach: [
        'The epidermis is the skin factory. At its bottom, new skin cells are made every day.',
        'Each new cell slowly gets pushed up towards the surface, like people moving up an escalator. The trip takes about four weeks. By the time a cell reaches the top, it has died and become part of the outer dead layer.',
        'This layer also makes melanin, the brown pigment that gives skin its colour and protects it from the sun.',
        'One surprise: the epidermis has no blood vessels at all. It gets its food by soaking it up from the layer below.'
      ],
      check: {
        q: 'Does the epidermis have its own blood vessels?',
        options: ['Yes, that is why every scratch bleeds', 'No, it soaks up food from the layer below'],
        answer: 1,
        why: 'Right, no blood vessels reach it. If a scratch bleeds, it went deeper, into the dermis. A tiny graze that does not bleed stayed in the epidermis.'
      }
    },
    {
      id: 'dermis', name: 'Dermis', sci: 'Dermis', layer: 'Dermis',
      meshes: ['PM3D_Cube3D5_945'], color: '#f1c3b1', dir: [0, 0, 0],
      teach: [
        'The dermis is the thick, strong middle layer. It is the "real" body of your skin.',
        'It is full of two kinds of fibres. Collagen is like strong rope: it stops your skin from tearing. Elastin is like a rubber band: it lets your skin stretch and snap back.',
        'The dermis is also where most of the action is. Blood vessels, nerves, sweat glands and hair roots all live here. Tattoo ink is put into this layer, which is why tattoos do not wash off.'
      ],
      check: {
        q: 'What gives skin its strength and its stretch?',
        options: ['Collagen and elastin fibres', 'The fat underneath', 'Tiny muscles everywhere'],
        answer: 0,
        why: 'Collagen is the rope and elastin is the rubber band. When they wear out with age or too much sun, skin wrinkles and sags.'
      }
    },
    {
      id: 'fat', name: 'Fat layer', sci: 'Subcutaneous tissue (hypodermis)', layer: 'Fat',
      meshes: ['PM3D_Sphere3D2_343'], color: '#f3d98b', dir: [0, -1.15, 0],
      teach: [
        'Under the skin is a layer of fat cells, packed together in little bunches like grapes.',
        'It does three jobs. It is a blanket that keeps your body heat in. It is a cushion that protects you when you bump into things. And it is a food store your body can use when it needs energy.',
        'It also holds the skin onto the muscles underneath.'
      ],
      check: {
        q: 'What is the main job of the fat layer under the skin?',
        options: ['Make sweat', 'Store energy and keep heat in', 'Make new skin cells'],
        answer: 1,
        why: 'The fat layer is a blanket, a cushion and a food store all in one.'
      }
    },
    {
      id: 'vessels', name: 'Blood vessels', sci: 'Dermal blood vessels', layer: 'Vessels',
      meshes: ['Skin_ZSphere6'], color: '#c9343f', dir: [1.25, 0, -.2],
      teach: [
        'These tiny tubes carry blood through your skin. The blood brings food and oxygen to the skin cells.',
        'They also work like your body\'s air conditioner. When you are hot, the vessels get wider, so more warm blood flows near the surface and the heat escapes into the air. When you are cold, they get narrower to keep the heat inside.',
        'That is why some people\'s faces go red when they are hot or after running.'
      ],
      check: {
        q: 'When you are hot, what do the blood vessels in your skin do?',
        options: ['Get narrower to hold heat in', 'Get wider so more heat escapes', 'Nothing changes'],
        answer: 1,
        why: 'Wider vessels bring more warm blood to the surface, where the heat can leave your body.'
      }
    },
    {
      id: 'nerves', name: 'Nerves and touch sensor', sci: 'Cutaneous nerves and a touch receptor', layer: 'Nerves',
      meshes: ['Skin_ZSphere7', 'Extract8'], color: '#e0a100', dir: [-1.25, 0, -.2],
      teach: [
        'Nerves are like electric wires. They carry messages from your skin to your brain.',
        'At their ends are tiny sensors. Some feel a light touch, some feel pressure, some feel heat or cold, and some feel pain.',
        'Many touch sensors only send a message when something changes. That is why you feel your shirt when you put it on, but then you stop noticing it.'
      ],
      check: {
        q: 'Why do you stop feeling your clothes after a while?',
        options: ['The sensors stop sending messages when nothing changes', 'Clothes are too light to feel', 'Your brain switches your skin off'],
        answer: 0,
        why: 'Many touch sensors only report changes. Move your sleeve and you feel it again.'
      }
    },
    {
      id: 'sweat', name: 'Sweat glands', sci: 'Eccrine sweat glands', layer: 'Glands',
      meshes: ['Skin_ZSphere29_11', 'Extract3_1'], color: '#3d8fd1', dir: [0, -.2, 1.3],
      teach: [
        'These are tiny coiled tubes, like a tangled string, deep in the skin. They make sweat and push it up a thin pipe to a hole on the surface called a pore.',
        'Sweat cools you down, but not because it is cold. It comes out warm. It cools you when it dries up: turning water into vapour takes heat away from your skin. It is the same reason a wet cloth on your head feels cool.',
        'You have between 2 and 4 million sweat glands.'
      ],
      check: {
        q: 'How does sweat cool you down?',
        options: ['Sweat comes out cold', 'Drying sweat carries heat away', 'Sweat blocks the sun'],
        answer: 1,
        why: 'Sweat cools you as it dries. That is why humid days feel so hot: the sweat cannot dry.'
      }
    },
    {
      id: 'hair', name: 'Hair', sci: 'Hair shaft', layer: 'Hair',
      meshes: ['Skin_ZSphere_4'], color: '#2d211b', dir: [0, 1.9, .2],
      teach: [
        'The hair you can see is dead. It is made of keratin, the same tough stuff as nails.',
        'Only the very bottom of the hair, the root deep inside the skin, is alive. That is where the hair grows, and that is where the nerves are.',
        'That is why cutting your hair does not hurt, but pulling it out does.'
      ],
      check: {
        q: 'Why does cutting your hair not hurt?',
        options: ['The hair you see is dead and has no nerves', 'Hair numbs itself', 'It does hurt, a little'],
        answer: 0,
        why: 'Only the root is alive and has nerves. Cut the dead part and you feel nothing.'
      }
    },
    {
      id: 'follicle', name: 'Hair root and oil gland', sci: 'Hair follicle with sebaceous gland', layer: 'Hair',
      meshes: ['Extract1'], color: '#e39b78', dir: [-.55, .3, 1.15],
      teach: [
        'The follicle is a small pocket in the skin where a hair grows from. Think of it as the hair\'s flower pot.',
        'Next to it is an oil gland. It makes sebum, a natural oil that keeps your hair and skin soft.',
        'Sometimes oil and dead skin cells get stuck in the pocket and block it. Germs grow inside and it swells up. That is a pimple.'
      ],
      check: {
        q: 'How does a pimple start?',
        options: ['Oil and dead cells block a hair pocket', 'Dirt sits on top of the skin', 'A sweat gland bursts'],
        answer: 0,
        why: 'Pimples start inside the pocket, not on the surface. Scrubbing harder does not unblock it.'
      }
    },
    {
      id: 'arrector', name: 'Goosebump muscle', sci: 'Arrector pili muscle', layer: 'Hair',
      meshes: ['PM3D_Sphere3D2_2'], color: '#b4474f', dir: [.6, .25, 1.2],
      teach: [
        'Every hair has its own tiny muscle attached to it.',
        'When you are cold or scared, the muscle squeezes and pulls the hair up straight. The skin around it bunches up into a little bump. Lots of them together are goosebumps.',
        'In furry animals, standing hair traps warm air or makes them look bigger. In humans, it mostly just leaves the bumps.'
      ],
      check: {
        q: 'What makes goosebumps?',
        options: ['Tiny muscles pull each hair upright', 'Skin shrinks in the cold', 'Blood rushes to the skin'],
        answer: 0,
        why: 'Each hair has its own little muscle. When it squeezes, you get a goosebump.'
      }
    }
  ]
};
