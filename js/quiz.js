// Before/after quiz for each world: the same 5 questions before exploring and after.
// They test the big ideas (and common wrong ideas), so the change in score shows what one visit taught.
// answer = index of the right option. "I don't know" is added by the app and counts as wrong.
export const QUIZ = {
  skin: [
    { q: 'Why does sweat cool you down?',
      options: ['Sweat comes out cold', 'It takes heat away from the skin as it dries', 'It blocks the sun', 'It slows down your blood'], answer: 1 },
    { q: 'The skin you see and touch on your arm is mostly…',
      options: ['Living, growing cells', 'Fat', 'Dead cells that keep flaking off', 'Muscle'], answer: 2 },
    { q: 'What gives you goosebumps?',
      options: ['Tiny muscles that pull each hair upright', 'Cold skin shrinking', 'Sweat glands filling up', 'Blood vessels bursting'], answer: 0 },
    { q: 'When you are hot, the blood vessels in your skin…',
      options: ['Get narrower to keep heat in', 'Stop the blood', 'Get wider so heat can escape', 'Do nothing'], answer: 2 },
    { q: 'What is the main job of the fat layer under the skin?',
      options: ['Makes sweat', 'Keeps heat in, cushions you and stores energy', 'Grows your hair', 'Feels touch'], answer: 1 },
  ],
  kick: [
    { q: 'A kicked ball\'s height is h = −5t² + 10t + 0.5. What shape is its path?',
      options: ['A straight line', 'A circle', 'A curve that rises, then falls (a parabola)', 'A zig-zag'], answer: 2 },
    { q: 'How do you find WHEN the ball lands?',
      options: ['Put t = 0 into the equation', 'Solve h = 0 with the quadratic (almighty) formula', 'Add all the numbers', 'Find the biggest number'], answer: 1 },
    { q: 'The formula gives t = 2.05 s and t = −0.05 s. When does the ball land?',
      options: ['−0.05 s', 'Both', '2.05 s, because time after the kick cannot be negative', 'Neither'], answer: 2 },
    { q: 'At the very top of its flight, how fast is the ball moving upwards?',
      options: ['0 m/s: it has stopped rising and is about to fall', 'As fast as at the kick', 'Its fastest', '10 m/s'], answer: 0 },
    { q: 'What does the derivative h′(t) = −10t + 10 tell you?',
      options: ['How high the ball is', 'Where the ball lands', 'How fast the height is changing at time t', 'How heavy the ball is'], answer: 2 },
  ],
  salt: [
    { q: 'When salt dissolves in water, the salt…',
      options: ['Disappears', 'Melts', 'Turns into water', 'Breaks into tiny particles spread through the water'], answer: 3 },
    { q: 'What is salt (NaCl) made of?',
      options: ['Sodium (+) and chloride (−) ions locked in a grid', 'Small salt molecules', 'Sodium and water', 'Tiny crystals of ice'], answer: 0 },
    { q: 'Why can water pull salt apart?',
      options: ['Water is hot', 'Each water molecule has a slightly + end and a slightly − end', 'Water is heavier than salt', 'Salt is soft'], answer: 1 },
    { q: 'You stir 10 g of salt into 100 g of water. What does the salty water weigh?',
      options: ['100 g', 'Less than 100 g', '110 g', 'It depends on the stirring'], answer: 2 },
    { q: 'Could you get the salt back?',
      options: ['No, it is gone forever', 'Yes, let the water evaporate and salt crystals form again', 'Only by freezing the water', 'Only in a factory'], answer: 1 },
  ],
};
