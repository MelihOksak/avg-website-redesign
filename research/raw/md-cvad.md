## COMP423/523: Computer Vision for Autonomous Driving – 2022

## Course Information

- Syllabus [[pdf](https://drive.google.com/file/d/10ogBuX2RLzBu6iLjVXRHHYFRNShkQu1e/view?usp=sharing)]
- TA: Ege Onat Özsüer (eozsuer16[at]ku.edu.tr)
- Office Hours: Monday, 5-6 pm
- Join our slack channel! Autonomous driving is a dream shared across various disciplines and actors in the field of AI. In this course, we approach it from the computer vision perspective. We are mainly interested in teaching the car to perceive its environment and act on it, drive. Considering highly dynamic and largely unconstrained environments encountered in real-life scenarios, self-driving presents several challenges. We will cover the existing approaches to some of the main challenges in self-driving by following the two dominant paradigms: end-to-end learning of driving and the modular approach.
We will start with the end-to-end learning part by covering imitation learning, direct perception, and reinforcement learning. Then, we will continue with the planning and prediction with some examples from the industry as well. We will start the perception part first with 3D perception including reconstruction, motion estimation, mapping and localization, and sensor fusion. In the second part of perception, we will focus on semantics including object detection, tracking, and segmentation. Finally, we will finish with a review of datasets and metrics frequently used in autonomous driving.
In this course, students will develop an understanding of the capabilities and the limitations of state-of-the-art computer vision solutions to autonomous driving. In addition, they will be able to implement and train simple models for end-to-end driving, prediction, 3D perception, and the perception of semantics.

### Assignments
There will be an assignment for each part:

- End-to-end driving
- Future prediction
- Perception: 3D and motion
- Perception: Semantics and Tracking The assignments will contain pen-and-paper questions and programming problems from the lecture notes and the additional readings, papers for the corresponding lectures.

### Prerequisites
Basic programming skills in Python, prior experience with [Deep Learning](http://www.deeplearningbook.org/) and [basic math skills](https://www.tml.cs.uni-tuebingen.de/teaching/2020_maths_for_ml/index.php) including probability, linear algebra, and calculus are required. It is highly recommended to have a keen interest in computer vision and machine learning problems and algorithms for the betterment of society.

## Grading
|

#### Method
|

#### Description
|

#### Weight (%)

| Participation | participation in discussions
or an oral exam at the end of the term | 10
| Assignments | 4 assignments, each 10% | 40
| Exam | at the end of the term | 20
| Project | Proposal + Progress + Final Report & Presentation | 30

## Lectures

- Introduction [[pdf](https://drive.google.com/file/d/1qj5Z_cr1uARmhMiTSKPh7pEiNK1QQ0Nu/view?usp=sharing)]
- Chapter 1 & 2 of the [survey](https://arxiv.org/abs/1704.05519).
- Imitation Learning [[pdf](https://drive.google.com/file/d/1nSJa8xA4sxKZobXNxziVBA931p_nCxY7/view?usp=sharing)]
- Chapter 15 of the [survey](https://arxiv.org/abs/1704.05519).
- [Talk](https://www.youtube.com/watch?v=g9-KRpkDYOk&ab_channel=AndreasGeiger) on “Learning Robust Driving Policies” by A. Geiger.
- CARLA Autonomous Driving Challenge 2020: [Talk](https://www.youtube.com/watch?v=xRM9yQUe4d0&ab_channel=CARLASimulator)
- Direct Perception [[pdf](https://drive.google.com/file/d/1pVpd29dyHAsMPCn9XI9ndg9ktOiGmw0U/view?usp=sharing)]
- Reinforcement Learning [[pdf](https://drive.google.com/file/d/1Arnk1_VLjqonpsGrUXt9EIoXBnFK9ib9/view?usp=sharing)] [[practice](https://drive.google.com/file/d/1dfdianjVtoWRvwTQa0BPd4C4lRzdD0Gt/view?usp=sharing)]
- Planning [[pdf](https://drive.google.com/file/d/1rRS5C9-Kd8mCHEjJO5O1bFu6s9H3s6cB/view?usp=sharing)]
- End-to-end Interpretable Neural Motion Planner, CVPR 2019 [[pdf](https://arxiv.org/abs/2101.06679)]
W. Zeng, W. Luo, S. Suo, A. Sadat, B. Yang, S. Casas, and R. Urtasun
- End-to-End Urban Driving by Imitating a Reinforcement Learning Coach, ICCV 2021 [[project](https://www.trace.ethz.ch/publications/2021/roach/index.html)]
Z. Zhang, A. Liniger, D. Dai, F. Yu, and L. Van Gool
- CVPR 2021 Tutorial: All About Self-Driving [[link](https://youtu.be/-nr7-PQQYrw?t=7870)]
- Prediction [[pdf1](https://drive.google.com/file/d/1TRF-3Q3dYhl8RUzvby4BzWZyh7QS_ZVn/view?usp=sharing), [pdf2](https://drive.google.com/file/d/1SNhiqzK2GjTWtVPW5amx-vdsGjuLuXkW/view?usp=sharing)]
- LaneGCN: Learning Lane Graph Representations for Motion Forecasting, ECCV 2020 [[pdf](https://arxiv.org/pdf/2007.13732)]
M. Liang, B. Yang, R. Hu, Y. Chen, R. Liao, S. Feng, and R. Urtasun
- VectorNet: Encoding HD Maps and Agent Dynamics from Vectorized Representation, CVPR 2020 [[project](https://arxiv.org/abs/2005.04259)]
J. Gao, C. Sun, H. Zhao, Y. Shen, D. Anguelov, C. Li, and Schmid
- Tutorial on Variational Autoencoders [[pdf]](https://arxiv.org/abs/1606.05908)
C. Doersch
- Stochastic Video Generation with a Learned Prior, ICML 2018 [[pdf](https://proceedings.mlr.press/v80/denton18a/denton18a.pdf)]
E. Denton and R. Fergus
- Stereo Matching [[pdf](https://drive.google.com/file/d/1cLnDQkoJ8T_HluRon0h4x6qc43eKTXBq/view?usp=sharing)]